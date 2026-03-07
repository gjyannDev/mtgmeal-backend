"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const stock_adjustment_types_1 = require("../../../modules/inventory/types/stock-adjustment.types");
const mongoose_1 = __importDefault(require("mongoose"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const inventory_utils_1 = require("../utils/inventory.utils");
const inventory_utils_2 = require("../../../modules/inventory/utils/inventory.utils");
class InventoryService {
    async assertMealIngredientUnitsCompatible(ingredientEntry) {
        if (!ingredientEntry || ingredientEntry.length === 0)
            return;
        const ingredientIds = ingredientEntry.map((i) => i.ingredientId);
        // DB is the source-of-truth for ingredient units.
        const items = await this.itemCrud.findAllDataInCollection({
            filter: { _id: { $in: ingredientIds } },
            options: { select: "_id itemName unit", lean: true },
        });
        const itemById = new Map();
        for (const item of items) {
            itemById.set(String(item._id), item);
        }
        for (const ing of ingredientEntry) {
            const item = itemById.get(String(ing.ingredientId));
            (0, appAssert_utils_1.default)(item, httpStatusCode_1.BAD_REQUEST, `Ingredient not found: ${String(ing.ingredientId)}`);
            const itemCategory = (0, inventory_utils_2.getUnitCategory)(item.unit);
            const mealCategory = (0, inventory_utils_2.getUnitCategory)(ing.unit);
            // Allow conversion ONLY within the same category.
            // This also enforces: count (pc/pcs) never mixes with mass/volume.
            (0, appAssert_utils_1.default)(itemCategory === mealCategory, httpStatusCode_1.BAD_REQUEST, `Unit mismatch for "${item.itemName}". Item unit is "${item.unit}" (${itemCategory}) but meal provided "${ing.unit}" (${mealCategory}).`);
        }
    }
    async assertNoIngredientUnitChangeOnUpdate(params) {
        const { mealId, nextIngredientEntry } = params;
        if (!nextIngredientEntry || nextIngredientEntry.length === 0)
            return;
        const currentMeal = await this.mealCrud.findById({
            id: mealId,
            options: { select: "ingredientEntry", lean: true },
        });
        (0, appAssert_utils_1.default)(currentMeal, httpStatusCode_1.NOT_FOUND, "Meal not found.");
        const currentUnitByIngredientId = new Map();
        for (const ing of currentMeal.ingredientEntry ?? []) {
            currentUnitByIngredientId.set(String(ing.ingredientId), ing.unit);
        }
        // Hard rule: if ingredient already exists on the meal, unit must not change.
        for (const nextIng of nextIngredientEntry) {
            const key = String(nextIng.ingredientId);
            const currentUnit = currentUnitByIngredientId.get(key);
            if (!currentUnit)
                continue; // new ingredient being added is allowed
            (0, appAssert_utils_1.default)(currentUnit === nextIng.unit, httpStatusCode_1.BAD_REQUEST, `You cannot change unit for an existing ingredient (${key}). Current unit is "${currentUnit}" but provided "${nextIng.unit}".`);
        }
    }
    constructor(itemRepository, mealRepository, mealCategoryRepository, mealPlanMealRepository, stockAdjustmentRepository) {
        this.itemRepository = itemRepository;
        this.mealRepository = mealRepository;
        this.mealCategoryRepository = mealCategoryRepository;
        this.mealPlanMealRepository = mealPlanMealRepository;
        this.stockAdjustmentRepository = stockAdjustmentRepository;
        this.skuExists = async (sku) => {
            const found = await this.itemCrud.findOne({
                filter: { sku, isDeleted: false },
                options: { select: "_id", lean: true },
            });
            return !!found;
        };
        this.createItem = async (data) => {
            const isItemExisting = await this.itemRepository.isItemExisting({
                itemName: data.itemName,
            });
            (0, appAssert_utils_1.default)(!isItemExisting, httpStatusCode_1.CONFLICT, "Item Name Already Exist.", "ITEM_NAME_ALREADY_EXIST" /* AppErrorCode.ItemNameExist */);
            // Normalize or auto-generate SKU if missing
            const normalizedSku = data.sku
                ? String(data.sku).trim()
                : "";
            if (!normalizedSku) {
                data.sku = await this.generateUniqueSku(data.itemName);
            }
            else {
                data.sku = normalizedSku.toUpperCase();
            }
            const item = await this.itemRepository.createItem(data);
            const created = item
                ? item.createdAt.getTime() === item.updatedAt.getTime()
                : false;
            return {
                item,
                created,
            };
        };
        this.updateItem = async ({ id, update, options, }) => {
            const updatedItem = await this.itemCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            const updated = updatedItem
                ? updatedItem.createdAt.getTime() === updatedItem.updatedAt.getTime()
                : false;
            return {
                updatedItem,
                updated,
            };
        };
        this.deleteItem = async ({ id, update, options, }) => {
            const deletedItem = await this.itemCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(deletedItem, httpStatusCode_1.NOT_FOUND, "Deleted item not found or Already Deleted");
            if (deletedItem.isDeleted) {
                return {
                    alreadyDeleted: true,
                    deletedItem,
                };
            }
            const deleted = deletedItem
                ? deletedItem.updatedAt.getTime() > deletedItem.createdAt.getTime()
                : false;
            return {
                deletedItem,
                deleted,
            };
        };
        this.getTableItemData = async ({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) => {
            return this.itemCrud.findPaginatedData({
                filter,
                pageIndex,
                pageSize,
                sort,
                options,
            });
        };
        this.createMeal = async (data) => {
            const isMealExisting = await this.mealRepository.isMealExisting({
                mealName: data.mealName,
            });
            (0, appAssert_utils_1.default)(!isMealExisting, httpStatusCode_1.CONFLICT, "Meal Name Already Exist.", "MEAL_NAME_ALREADY_EXIST" /* AppErrorCode.MealNameExist */);
            // Allow conversion later, but only if ingredient units are compatible by category.
            await this.assertMealIngredientUnitsCompatible(data.ingredientEntry);
            const meal = await this.mealRepository.createMeal(data);
            const created = meal
                ? meal.createdAt.getTime() === meal.updatedAt.getTime()
                : false;
            return {
                meal,
                created,
            };
        };
        this.updateMeal = async ({ id, update, options, }) => {
            // If the client updates the recipe, enforce:
            // 1) unit must not change for existing ingredients (hard rule)
            // 2) ingredient unit category must match the Item's unit category (conversion-safe)
            const nextIngredientEntry = update?.ingredientEntry;
            if (nextIngredientEntry) {
                await this.assertNoIngredientUnitChangeOnUpdate({
                    mealId: id,
                    nextIngredientEntry,
                });
                await this.assertMealIngredientUnitsCompatible(nextIngredientEntry);
            }
            const updatedMeal = await this.mealCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            const updated = updatedMeal
                ? updatedMeal.createdAt.getTime() === updatedMeal.updatedAt.getTime()
                : false;
            return {
                updatedMeal,
                updated,
            };
        };
        this.deleteMealAndCascadeMacros = async ({ id, update, options, }) => {
            return this.mealCrud.withTransaction(async (session, registerPostCommit) => {
                const current = await this.mealCrud.findById({
                    id,
                    options: { lean: true },
                });
                (0, appAssert_utils_1.default)(current, httpStatusCode_1.NOT_FOUND, "Meal not found.");
                if (current.isDeleted) {
                    return {
                        alreadyDeleted: true,
                        deletedMeal: current,
                        deleted: false,
                    };
                }
                const filter = {
                    mealId: new mongoose_1.default.Types.ObjectId(id),
                };
                await this.deleteMacros({ filter, session });
                const deletedMeal = await this.mealCrud.findByIdAndUpdate({
                    id,
                    update,
                    options: {
                        ...options,
                        session,
                    },
                });
                (0, appAssert_utils_1.default)(deletedMeal, httpStatusCode_1.NOT_FOUND, "Deleted meal not found or Already Deleted");
                const deleted = deletedMeal
                    ? deletedMeal.createdAt.getTime() === deletedMeal.updatedAt.getTime()
                    : false;
                return {
                    deletedMeal,
                    deleted,
                };
            });
        };
        this.getTableMealData = async ({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) => {
            return this.mealCrud.findPaginatedData({
                filter,
                pageIndex,
                pageSize,
                sort,
                options,
            });
        };
        this.createMealCategory = async (data) => {
            const isCategoryExisting = await this.mealCategoryRepository.isMealCategoryExisting({
                name: data.name,
            });
            (0, appAssert_utils_1.default)(!isCategoryExisting, httpStatusCode_1.CONFLICT, "Category Already Exist.", "MEAL_CATEGORY_ALREADY_EXIST" /* AppErrorCode.MealCategoryExist */);
            const mealCategory = await this.mealCategoryRepository.createMealCategory(data);
            const created = mealCategory
                ? mealCategory.createdAt.getTime() === mealCategory.updatedAt.getTime()
                : false;
            return {
                mealCategory,
                created,
            };
        };
        this.updateMealCategory = async ({ id, update, options, }) => {
            const updateMealCategory = await this.mealCategoryCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            const updated = updateMealCategory
                ? updateMealCategory.createdAt.getTime() ===
                    updateMealCategory.updatedAt.getTime()
                : false;
            return {
                updateMealCategory,
                updated,
            };
        };
        this.deleteMealCategory = async ({ id, session, }) => {
            const deletedMealCategory = await this.mealCategoryCrud.deleteById({
                id,
                session,
            });
            (0, appAssert_utils_1.default)(deletedMealCategory, httpStatusCode_1.NOT_FOUND, "Deleted meal category not found or Already Deleted");
            const deleted = deletedMealCategory
                ? deletedMealCategory.createdAt.getTime() ===
                    deletedMealCategory.updatedAt.getTime()
                : false;
            return {
                deletedMealCategory,
                deleted,
            };
        };
        this.getTableMealCategoryData = async ({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) => {
            return this.mealCategoryCrud.findPaginatedData({
                filter,
                pageIndex,
                pageSize,
                sort,
                options,
            });
        };
        this.getAllMealCategoryOptions = async ({ filter, options, }) => {
            return this.mealCategoryCrud.findAllDataInCollection({ filter, options });
        };
        this.assignMacrosMealPlanMeal = async ({ filter, update, session, }) => {
            const assigned_macros = await this.mealPlanMealRepository.upsertByPlanAndMeal({
                filter,
                update,
                session,
            });
            const created = assigned_macros
                ? assigned_macros.createdAt.getTime() ===
                    assigned_macros.updatedAt.getTime()
                : false;
            return {
                assigned_macros,
                created,
            };
        };
        this.getItemOptions = async ({ filter, options, }) => {
            return this.itemCrud.findAllDataInCollection({ filter, options });
        };
        this.getItemById = async ({ id, options }) => {
            return this.itemCrud.findById({ id, options });
        };
        this.getMealPlanMacrosById = async ({ filter, options, }) => {
            return this.mealPlanMealCrud.findOne({ filter, options });
        };
        this.updateMacros = async ({ id, update, options, }) => {
            const updateMacros = await this.mealPlanMealCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            const updated = updateMacros
                ? updateMacros.createdAt.getTime() === updateMacros.updatedAt.getTime()
                : false;
            return {
                updateMacros,
                updated,
            };
        };
        this.getAllMacrosPerMealId = async ({ filter, options, }) => {
            return await this.mealPlanMealCrud.findAllDataInCollection({
                filter,
                options,
            });
        };
        this.deleteMacros = async ({ filter, session, }) => {
            const deletedMacros = await this.mealPlanMealCrud.deleteMany({
                filter,
                session,
            });
            (0, appAssert_utils_1.default)(deletedMacros, httpStatusCode_1.NOT_FOUND, "Deleted macros not found or Already Deleted");
            return deletedMacros;
        };
        this.getMealOptions = async (slot) => {
            const options = {
                select: "_id mealName createdAt",
            };
            const filter = {};
            if (slot) {
                const categoryName = (0, inventory_utils_1.slotToCategoryName)(slot);
                (0, appAssert_utils_1.default)(categoryName, httpStatusCode_1.BAD_REQUEST, `Invalid slot: ${slot}`);
                const category = await this.mealCategoryCrud.findOne({
                    filter: { name: categoryName },
                    options: { lean: true },
                });
                (0, appAssert_utils_1.default)(category, httpStatusCode_1.NOT_FOUND, `Meal category not found for slot: ${slot}`);
                filter.mealCategoryId = category._id;
            }
            return this.mealCrud.findAllDataInCollection({ filter, options });
        };
        this.buildMealSnapShot = async (mealId, mealPlanId) => {
            const options = {
                lean: true,
            };
            const meal = await this.mealCrud.findById({
                id: mealId,
                options,
            });
            (0, appAssert_utils_1.default)(meal, httpStatusCode_1.NOT_FOUND, "Meal not found for snapshot.");
            const nutritional = await this.mealPlanMealCrud.findOne({
                filter: {
                    mealPlanId: new mongoose_1.default.Types.ObjectId(mealPlanId),
                    mealId: new mongoose_1.default.Types.ObjectId(mealId),
                },
                options: {
                    lean: true,
                },
            });
            (0, appAssert_utils_1.default)(nutritional, httpStatusCode_1.NOT_FOUND, "Nutritional not found for snapshot.");
            return {
                mealId: meal._id,
                mealName: meal.mealName,
                mealCategoryId: meal.mealCategoryId,
                nutritional: nutritional.nutritional,
                allergenTags: meal.allergenTags ?? [],
                ingredients: (meal.ingredientEntry ?? []).map((ing) => ({
                    ingredientId: ing.ingredientId,
                    ingredientName: ing.ingredientName,
                    quantity: ing.quantity,
                    unit: ing.unit,
                })),
            };
        };
        this.adjustStock = async (data) => {
            const item = await this.itemCrud.findById({
                id: data.itemId,
                options: { lean: true },
            });
            (0, appAssert_utils_1.default)(item, httpStatusCode_1.NOT_FOUND, "Item not found.");
            const previousStock = item.currentStock;
            const isStockIn = data.type === stock_adjustment_types_1.StockAdjustmentTypeEnum.StockIn;
            const newStock = isStockIn
                ? previousStock + data.quantity
                : previousStock - data.quantity;
            (0, appAssert_utils_1.default)(newStock >= 0, httpStatusCode_1.BAD_REQUEST, `Insufficient stock. Current stock is ${previousStock} ${item.unit}, cannot deduct ${data.quantity} ${item.unit}.`);
            return this.itemCrud.withTransaction(async (session) => {
                const updatedItem = await this.itemCrud.findByIdAndUpdate({
                    id: data.itemId,
                    update: { currentStock: newStock, reorderLevel: item.reorderLevel },
                    options: { new: true, runValidators: true, session },
                });
                const adjustmentLog = await this.stockAdjustmentCrud.create({
                    itemId: data.itemId,
                    type: data.type,
                    quantity: data.quantity,
                    unit: item.unit,
                    reason: data.reason,
                    notes: data.notes,
                    previousStock,
                    newStock,
                }, session);
                return {
                    updatedItem,
                    adjustmentLog,
                };
            });
        };
        this.generateUniqueSku = async (itemName) => {
            const base = (0, inventory_utils_2.buildSkuBase)(itemName);
            // Try a few random candidates before falling back to timestamp
            for (let i = 0; i < 5; i++) {
                const candidate = `${base}-${Math.random()
                    .toString(36)
                    .slice(2, 8)
                    .toUpperCase()}`;
                const exists = await this.skuExists(candidate);
                if (!exists)
                    return candidate;
            }
            return `${base}-${Date.now().toString(36).toUpperCase()}`;
        };
        this.itemCrud = new BaseService_1.default(itemRepository);
        this.mealCrud = new BaseService_1.default(mealRepository);
        this.mealCategoryCrud = new BaseService_1.default(mealCategoryRepository);
        this.mealPlanMealCrud = new BaseService_1.default(mealPlanMealRepository);
        this.stockAdjustmentCrud = new BaseService_1.default(stockAdjustmentRepository);
    }
}
exports.default = InventoryService;
