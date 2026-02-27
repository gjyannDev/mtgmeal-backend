"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const kitchen_stock_types_1 = require("../../../modules/inventory/types/kitchen.stock.types");
const inventory_utils_1 = require("../../../modules/inventory/utils/inventory.utils");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const luxon_1 = require("luxon");
class KitchenStockService {
    constructor(kitchenStockRepository, itemRepository, orderRepository, inventoryDeductionRepository, notificationHandler) {
        this.kitchenStockRepository = kitchenStockRepository;
        this.itemRepository = itemRepository;
        this.orderRepository = orderRepository;
        this.inventoryDeductionRepository = inventoryDeductionRepository;
        this.notificationHandler = notificationHandler;
        this.aggregateKitchenIngredientsService = async ({ kitchenDateISO, deliveryArea, deliveryWindow, customerNotes, }) => {
            const aggregatedIng = await this.orderRepository.aggregateKitchenIngredientsByDate({
                kitchenDateISO,
                deliveryArea,
                deliveryWindow,
                customerNotes,
            });
            const ingredientIds = aggregatedIng.map((ing) => ing._id.ingredientId);
            const items = await this.itemCrud.findAllDataInCollection({
                filter: {
                    _id: { $in: ingredientIds },
                },
                options: {
                    lean: true,
                    select: {
                        unit: 1,
                    },
                },
            });
            const itemUnitById = new Map();
            const missing = [];
            const totalsByIngredient = new Map();
            for (const item of items) {
                itemUnitById.set(String(item._id), item.unit);
            }
            for (const ingredient of aggregatedIng) {
                const ingredientId = ingredient._id.ingredientId;
                const idStr = String(ingredientId);
                const itemUnit = itemUnitById.get(idStr);
                if (!itemUnit) {
                    missing.push(idStr);
                    continue;
                }
                const fromUnit = (0, inventory_utils_1.normalizeUnit)(ingredient._id.unit);
                const converted = (0, inventory_utils_1.convertQuantityStrict)(Number(ingredient.totalQty), fromUnit, itemUnit);
                const previous = totalsByIngredient.get(idStr);
                if (!previous) {
                    totalsByIngredient.set(idStr, {
                        ingredientId,
                        ingredientName: ingredient.ingredientName,
                        requiredQuantity: converted,
                        unit: itemUnit,
                    });
                }
                else {
                    previous.requiredQuantity += converted;
                }
            }
            (0, appAssert_utils_1.default)(!missing.length, httpStatusCode_1.NOT_FOUND, `Missing Items for ingredientIds: ${missing.join(", ")}`);
            return Array.from(totalsByIngredient.values());
        };
        this.duductEndOfDayKitchenStock = async (kitchenDateISO) => {
            const kitchenDate = kitchenDateISO ?? luxon_1.DateTime.now().setZone("Asia/Manila").toISODate();
            (0, appAssert_utils_1.default)(kitchenDate, httpStatusCode_1.NOT_FOUND, "Kitchen Date Not Found.");
            // check if already processed
            const isInventoryDeductExist = await this.inventoryDeductionCrud.findOne({
                filter: { kitchenDate },
            });
            if (isInventoryDeductExist?.status === kitchen_stock_types_1.DeductionRunStatus.Completed)
                return { skipped: true, reason: "already_completed", kitchenDate };
            if (isInventoryDeductExist?.status === kitchen_stock_types_1.DeductionRunStatus.Processing)
                return { skipped: true, reason: "already_processing", kitchenDate };
            // mark deduction as processing
            const runDeductProcess = await this.inventoryDeductionCrud.findOrCreate({
                filter: { kitchenDate },
                update: {
                    $set: { status: kitchen_stock_types_1.DeductionRunStatus.Processing, lastError: null },
                    $inc: { attemptCount: 1 },
                },
            });
            try {
                // get aggregated ingredients
                const ingredientsToDeduct = await this.aggregateKitchenIngredientsService({
                    kitchenDateISO: kitchenDateISO,
                });
                // fetch current stock (outside transaction for pre-validation)
                const ingredientIds = ingredientsToDeduct.map((ing) => ing.ingredientId);
                const items = await this.itemCrud.findAllDataInCollection({
                    filter: { _id: { $in: ingredientIds } },
                    options: {
                        select: { currentStock: 1, unit: 1, itemName: 1 },
                        lean: true,
                    },
                });
                const itemById = new Map();
                for (const it of items)
                    itemById.set(String(it._id), it);
                const shortages = [];
                // check shortages and prepare updates
                const updates = ingredientsToDeduct.map((ing) => {
                    const it = itemById.get(String(ing.ingredientId));
                    (0, appAssert_utils_1.default)(it, httpStatusCode_1.NOT_FOUND, `Item not found: ${ing.ingredientId}`);
                    // convert to base units for calculation
                    const currentBase = (0, inventory_utils_1.toBaseUnit)(Number(it.currentStock), it.unit);
                    const requiredBase = (0, inventory_utils_1.toBaseUnit)(Number(ing.requiredQuantity), ing.unit);
                    const nextBase = currentBase - requiredBase;
                    if (nextBase < 0) {
                        const currentDisplay = Number((currentBase / (0, inventory_utils_1.unitMultiplier)(it.unit)).toFixed(2));
                        const requiredDisplay = Number((requiredBase / (0, inventory_utils_1.unitMultiplier)(ing.unit)).toFixed(2));
                        shortages.push(`${it.itemName} (${currentDisplay} ${it.unit} < ${requiredDisplay} ${ing.unit})`);
                    }
                    // compute new stock (rounded to 2 decimals using normal rounding)
                    const nextStock = Number((nextBase / (0, inventory_utils_1.unitMultiplier)(it.unit)).toFixed(2));
                    return {
                        updateOne: {
                            filter: { _id: ing.ingredientId },
                            update: { $set: { currentStock: nextStock } },
                        },
                    };
                });
                // if there are shortages, mark as failed and return without deducting
                if (shortages.length) {
                    const errorMessage = `Insufficient stock: ${shortages.join(" | ")}`;
                    await this.inventoryDeductionCrud.updateOne({
                        filter: { _id: runDeductProcess.id },
                        update: {
                            $set: {
                                status: kitchen_stock_types_1.DeductionRunStatus.Failed,
                                lastError: errorMessage,
                                processedAt: new Date(),
                                meta: {
                                    ingredientLines: ingredientsToDeduct.length,
                                    shortages,
                                },
                            },
                        },
                    });
                    await this.notificationHandler?.createStockDeductionNotification({
                        kitchenDate,
                        status: "failed",
                        shortages,
                    });
                    return {
                        skipped: true,
                        reason: "insufficient_stock",
                        kitchenDate,
                        message: errorMessage,
                        shortages,
                    };
                }
                // all stock is sufficient - proceed with deduction in a transaction
                const transactionResult = await this.itemCrud.withTransaction(async (session) => {
                    // apply deductions
                    await this.itemCrud.bulkWrite({
                        operations: updates,
                        options: { session: session },
                    });
                    // mark deduction as completed
                    await this.inventoryDeductionCrud.updateOne({
                        filter: { _id: runDeductProcess.id },
                        update: {
                            $set: {
                                status: kitchen_stock_types_1.DeductionRunStatus.Completed,
                                processedAt: new Date(),
                                meta: { ingredientLines: ingredientsToDeduct.length },
                            },
                        },
                        options: { session },
                    });
                    return { deducted: ingredientsToDeduct.length };
                });
                await this.notificationHandler?.createStockDeductionNotification({
                    kitchenDate,
                    status: "completed",
                    ingredientsDeducted: transactionResult.deducted,
                });
                return {
                    skipped: false,
                    kitchenDate,
                    deducted: transactionResult.deducted,
                };
            }
            catch (error) {
                // Any unexpected error (aggregation failure, transaction failure, etc.)
                // must reset the status from Processing → Failed so the next cron run
                // isn't permanently blocked by the "already_processing" guard.
                const errorMessage = error?.message ?? "Unexpected error during deduction";
                await this.inventoryDeductionCrud.updateOne({
                    filter: { _id: runDeductProcess.id },
                    update: {
                        $set: {
                            status: kitchen_stock_types_1.DeductionRunStatus.Failed,
                            lastError: errorMessage,
                            processedAt: new Date(),
                        },
                    },
                });
                await this.notificationHandler?.createStockDeductionNotification({
                    kitchenDate,
                    status: "failed",
                    shortages: [errorMessage],
                });
                throw error;
            }
        };
        this.kitchenStockCrud = new BaseService_1.default(kitchenStockRepository);
        this.itemCrud = new BaseService_1.default(itemRepository);
        this.orderCrud = new BaseService_1.default(orderRepository);
        this.inventoryDeductionCrud =
            new BaseService_1.default(inventoryDeductionRepository);
    }
}
exports.default = KitchenStockService;
