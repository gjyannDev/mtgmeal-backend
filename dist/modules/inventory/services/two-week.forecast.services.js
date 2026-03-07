"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const inventory_types_1 = require("../types/inventory.types");
const inventory_utils_1 = require("../utils/inventory.utils");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const notification_types_1 = require("../../../modules/notifications/types/notification.types");
/**
 * Two-Week Forecast Service
 *
 * Purpose: Calculate future ingredient demand based on scheduled orders
 *
 * Key Logic:
 * 1. Query all scheduled orders for next 14 days
 * 2. Extract ingredients from order meals
 * 3. Aggregate quantities by ingredient
 * 4. Compare with current stock
 * 5. Determine if reordering needed
 *
 * This gives "forward-looking" intelligence vs traditional "backward-looking" analytics
 */
class TwoWeekForecastService {
    constructor(orderRepository, itemRepository) {
        this.orderRepository = orderRepository;
        this.itemRepository = itemRepository;
        this.getStockAlertSummary = async ({ forecastDays = 14, includeItems, safetyBufferPercent = 20, startDate, pageSize = 10, pageIndex = 0, }) => {
            const allForecasts = await this.calculateAllItemsForecasts({
                forecastDays,
                safetyBufferPercent,
                startDate,
            });
            let outOfStockCount = 0;
            let criticalCount = 0;
            let lowStockCount = 0;
            let reorderNeededCount = 0;
            let adequateCount = 0;
            const categorizedItems = includeItems
                ? {
                    outOfStock: [],
                    critical: [],
                    lowStock: [],
                    reorderNeeded: [],
                }
                : null;
            for (const forecast of allForecasts) {
                const stockPercentage = forecast.totalNeeded > 0
                    ? Math.round((forecast.currentStock / forecast.totalNeeded) * 100)
                    : 100;
                let remark;
                let category;
                switch (forecast.priority) {
                    case notification_types_1.NotificationPriority.Critical:
                        if (forecast.currentStock <= 0) {
                            remark = "Out of Stock";
                            category = inventory_types_1.StockAlertCategoryEnum.OutOfStock;
                        }
                        else {
                            remark = "Critical - Reorder Immediately";
                            category = inventory_types_1.StockAlertCategoryEnum.Critical;
                        }
                        break;
                    case notification_types_1.NotificationPriority.High:
                        remark = "Reorder Needed";
                        category = inventory_types_1.StockAlertCategoryEnum.ReorderNeeded;
                        break;
                    case notification_types_1.NotificationPriority.Medium:
                        remark = "Reorder Needed";
                        category = inventory_types_1.StockAlertCategoryEnum.ReorderNeeded;
                        break;
                    case notification_types_1.NotificationPriority.Low:
                        remark = "Low Stock";
                        category = inventory_types_1.StockAlertCategoryEnum.LowsStock;
                        break;
                    case notification_types_1.NotificationPriority.Good:
                    default:
                        adequateCount++;
                        continue;
                }
                if (category === inventory_types_1.StockAlertCategoryEnum.OutOfStock)
                    outOfStockCount++;
                else if (category === inventory_types_1.StockAlertCategoryEnum.Critical)
                    criticalCount++;
                else if (category === inventory_types_1.StockAlertCategoryEnum.LowsStock)
                    lowStockCount++;
                else if (category === inventory_types_1.StockAlertCategoryEnum.ReorderNeeded)
                    reorderNeededCount++;
                if (includeItems && categorizedItems) {
                    categorizedItems[category].push({
                        ...forecast,
                        stockPercentage: Math.min(stockPercentage, 100),
                        remark,
                    });
                }
            }
            if (!includeItems) {
                return {
                    outOfStockCount,
                    criticalCount,
                    lowStockCount,
                    reorderNeededCount,
                    adequateCount,
                    totalItems: allForecasts.length,
                };
            }
            const allItems = [
                ...categorizedItems.outOfStock,
                ...categorizedItems.critical,
                ...categorizedItems.lowStock,
                ...categorizedItems.reorderNeeded,
            ];
            const skip = pageIndex * pageSize;
            const paginatedItems = allItems.slice(skip, skip + pageSize);
            return {
                rows: paginatedItems,
                totalCount: allItems.length,
            };
        };
        this.generateStockStatusReportData = async (params = {}) => {
            const items = await this.itemCrud.findAllDataInCollection({
                filter: { isDeleted: false },
                options: { lean: true },
            });
            const forecasts = await this.calculateAllItemsForecasts(params);
            const forecastMap = new Map(forecasts.map((f) => [String(f.itemId), f]));
            const priorityOrder = {
                critical: 0,
                high: 1,
                medium: 2,
                low: 3,
                good: 4,
            };
            const reportItems = items.map((item) => {
                const forecast = forecastMap.get(String(item._id));
                const unitCost = item.unitCost ?? 0;
                return {
                    sku: item.sku,
                    itemName: item.itemName,
                    itemCategory: item.itemCategory ?? null,
                    currentStock: item.currentStock,
                    unit: item.unit,
                    reorderLevel: item.reorderLevel ?? 0,
                    unitCost,
                    expirationDate: item.expirationDate ?? null,
                    twoWeekDemand: forecast?.twoWeekDemand ?? 0,
                    daysUntilStockout: forecast?.daysUntilStockout ?? 999,
                    recommendedOrder: forecast?.recommendedOrder ?? 0,
                    priority: forecast?.priority ?? notification_types_1.NotificationPriority.Good,
                    totalValue: item.currentStock * unitCost,
                };
            });
            reportItems.sort((a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99));
            const flaggedItems = reportItems.filter((item) => [
                notification_types_1.NotificationPriority.Critical,
                notification_types_1.NotificationPriority.High,
                notification_types_1.NotificationPriority.Medium,
            ].includes(item.priority));
            const summary = {
                totalItems: reportItems.length,
                criticalCount: reportItems.filter((i) => i.priority === notification_types_1.NotificationPriority.Critical).length,
                highCount: reportItems.filter((i) => i.priority === notification_types_1.NotificationPriority.High).length,
                mediumCount: reportItems.filter((i) => i.priority === notification_types_1.NotificationPriority.Medium).length,
                lowCount: reportItems.filter((i) => i.priority === notification_types_1.NotificationPriority.Low).length,
                goodCount: reportItems.filter((i) => i.priority === notification_types_1.NotificationPriority.Good).length,
                totalStockValue: reportItems.reduce((sum, i) => sum + i.totalValue, 0),
                buyListGenerated: false,
            };
            const now = luxon_1.DateTime.now().setZone("Asia/Manila");
            const reportNumber = `SSR-${now.toFormat("yyyyMMdd")}-${now.toFormat("HHmmss")}`;
            const generatedAt = now.toFormat("MMMM dd, yyyy hh:mm a");
            return {
                reportNumber,
                generatedAt,
                summary,
                items: reportItems,
                flaggedItems,
            };
        };
        this.orderCrud = new BaseService_1.default(orderRepository);
        this.itemCrud = new BaseService_1.default(itemRepository);
    }
    async calculateItemForecast(itemId, params = {}) {
        const { startDate = luxon_1.DateTime.now().setZone("Asia/Manila").toISODate(), forecastDays = 14, //This need to be changes will based on deliverydate
        safetyBufferPercent = 20, // 20% safety buffer by default
         } = params;
        const item = await this.itemCrud.findById({ id: itemId });
        (0, appAssert_utils_1.default)(item, httpStatusCode_1.NOT_FOUND, `Item not found: ${itemId}`);
        const start = luxon_1.DateTime.fromISO(startDate);
        const end = start.plus({ days: forecastDays });
        const orders = await this.orderCrud.findAllDataInCollection({
            filter: {
                deliveryDate: {
                    $gte: start.toISODate(),
                    $lte: end.toISODate(),
                },
                orderStatus: {
                    $in: [
                        "scheduled",
                        "in_kitchen",
                        "prepared",
                        "assigned",
                        "out_for_delivery",
                    ],
                },
            },
            options: { lean: true },
        });
        let totalDemand = 0;
        let ordersAffected = 0;
        for (const order of orders) {
            // Each order has meals, each meal has ingredients
            for (const meal of order.meals || []) {
                const ingredients = meal.snapshot?.ingredients || [];
                // Find this specific ingredient in the meal
                for (const ingredient of ingredients) {
                    const ingIdStr = String(ingredient.ingredientId);
                    const itemIdStr = String(item._id);
                    if (ingIdStr === itemIdStr) {
                        const normalizedUnit = (0, inventory_utils_1.normalizeUnit)(ingredient.unit);
                        const convertedQty = (0, inventory_utils_1.convertQuantityStrict)(ingredient.quantity, normalizedUnit, item.unit);
                        totalDemand += convertedQty;
                        ordersAffected++;
                    }
                }
            }
        }
        const safetyBuffer = (totalDemand * safetyBufferPercent) / 100;
        const totalNeeded = totalDemand + safetyBuffer;
        const shortage = totalNeeded - item.currentStock;
        const averageDailyUsage = totalDemand / forecastDays;
        const daysUntilStockout = averageDailyUsage > 0
            ? Math.floor(item.currentStock / averageDailyUsage)
            : 999; // Essentially infinite if not being used
        let priority;
        // Check reorder level first (static inventory management)
        const belowReorderLevel = item.reorderLevel && item.currentStock < item.reorderLevel;
        if (item.currentStock <= 0) {
            priority = notification_types_1.NotificationPriority.Critical; // Out of stock (regardless of demand)
        }
        else if (daysUntilStockout <= 2 && totalDemand > 0) {
            priority = notification_types_1.NotificationPriority.Critical; // Stock runs out in 2 days with active demand
        }
        else if (shortage > 0) {
            priority = notification_types_1.NotificationPriority.High; // Won't cover two weeks
        }
        else if (belowReorderLevel && totalDemand === 0) {
            // Item below reorder level but not in any scheduled orders
            priority = notification_types_1.NotificationPriority.Medium; // Should reorder as precaution
        }
        else if (shortage > -(safetyBuffer / 2)) {
            priority = notification_types_1.NotificationPriority.Medium; // Barely covers two weeks
        }
        else if (shortage > -safetyBuffer) {
            priority = notification_types_1.NotificationPriority.Low; // Has buffer but getting closer to threshold
        }
        else if (belowReorderLevel) {
            // Below reorder level but has demand covered
            priority = notification_types_1.NotificationPriority.Low; // Monitor closely
        }
        else {
            priority = notification_types_1.NotificationPriority.Good; // Sufficient stock
        }
        // Calculate recommended order AFTER priority so we can give context-aware suggestions
        let recommendedOrder;
        if (shortage > 0) {
            // Definite shortage — order to cover gap + 10% extra cushion
            recommendedOrder = Math.ceil(shortage + totalDemand * 0.1);
        }
        else if (priority === notification_types_1.NotificationPriority.Medium) {
            // Barely covers or below reorder with no demand — top up to full totalNeeded
            const topUp = totalNeeded - item.currentStock;
            if (topUp > 0) {
                recommendedOrder = Math.ceil(topUp);
            }
            else if (belowReorderLevel && item.reorderLevel) {
                // No demand scenario: order up to reorder level
                recommendedOrder = Math.ceil(item.reorderLevel - item.currentStock);
            }
            else {
                recommendedOrder = 0;
            }
        }
        else if (priority === notification_types_1.NotificationPriority.Low) {
            // Has some buffer but below reorder level — order to restore to reorder level
            if (belowReorderLevel && item.reorderLevel) {
                recommendedOrder = Math.ceil(item.reorderLevel - item.currentStock);
            }
            else {
                recommendedOrder = 0;
            }
        }
        else {
            recommendedOrder = 0;
        }
        return {
            itemId: item._id,
            itemName: item.itemName,
            unit: item.unit,
            currentStock: item.currentStock,
            twoWeekDemand: Number(totalDemand.toFixed(2)),
            ordersAffected,
            safetyBuffer: Number(safetyBuffer.toFixed(2)),
            totalNeeded: Number(totalNeeded.toFixed(2)),
            shortage: Number(shortage.toFixed(2)),
            recommendedOrder,
            priority,
            daysUntilStockout,
            needsReorder: shortage > 0,
        };
    }
    async calculateAllItemsForecasts(params = {}) {
        // Get all active (non-deleted) items
        const items = await this.itemCrud.findAllDataInCollection({
            filter: { isDeleted: false },
            options: { lean: true },
        });
        // Calculate forecast for each item
        const forecasts = [];
        for (const item of items) {
            try {
                const forecast = await this.calculateItemForecast(String(item._id), params);
                forecasts.push(forecast);
            }
            catch (error) {
                console.error(`Failed to calculate forecast for ${item.itemName}:`, error);
            }
        }
        return forecasts;
    }
    async getItemsNeedingReorder(params = {}) {
        const allForecasts = await this.calculateAllItemsForecasts(params);
        // Filter to only items that need reordering
        return allForecasts.filter((forecast) => forecast.needsReorder);
    }
}
exports.default = TwoWeekForecastService;
