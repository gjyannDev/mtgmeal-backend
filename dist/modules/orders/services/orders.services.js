"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const order_repository_1 = __importDefault(require("../repository/order.repository"));
const orders_types_1 = require("../types/orders.types");
const date_orders_utils_1 = require("../utils/date.orders.utils");
const meal_plan_utils_1 = require("../../../modules/meal-plans/utils/meal.plan.utils");
const inventory_services_1 = __importDefault(require("../../../modules/inventory/services/inventory.services"));
const item_repository_1 = __importDefault(require("../../../modules/inventory/repository/item.repository"));
const meal_repository_1 = __importDefault(require("../../../modules/inventory/repository/meal.repository"));
const meal_category_repository_1 = __importDefault(require("../../../modules/inventory/repository/meal-category.repository"));
const meal_plan_meal_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/meal-plan.meal.repository"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const inventory_deduction_repository_1 = __importDefault(require("../../../modules/inventory/repository/inventory.deduction.repository"));
const kitchen_stock_repository_1 = __importDefault(require("../../../modules/inventory/repository/kitchen.stock.repository"));
const kitchen_stock_services_1 = __importDefault(require("../../../modules/inventory/services/kitchen.stock.services"));
const stock_adjustment_repository_1 = __importDefault(require("../../../modules/inventory/repository/stock-adjustment.repository"));
const weekly_slot_services_1 = require("./weekly-slot.services");
const itemRepository = new item_repository_1.default();
const mealRepository = new meal_repository_1.default();
const mealCategoryRepository = new meal_category_repository_1.default();
const mealPlanMealRepository = new meal_plan_meal_repository_1.default();
const orderRepository = new order_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const inventoryDeductionRepository = new inventory_deduction_repository_1.default();
const stockAdjustmentRepository = new stock_adjustment_repository_1.default();
const kitchenStockService = new kitchen_stock_services_1.default(kitchenStockRepository, itemRepository, orderRepository, inventoryDeductionRepository);
class OrderService {
    constructor(orderRepository, subscriptionRepository, mealPlanService, kitchenStockRepository) {
        this.orderRepository = orderRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.mealPlanService = mealPlanService;
        this.kitchenStockRepository = kitchenStockRepository;
        this.createOrdersService = async ({ subscriptionData, saleTransactionData, sessionData, session, }) => {
            const metaData = sessionData.metadata;
            const inventoryService = new inventory_services_1.default(itemRepository, mealRepository, mealCategoryRepository, mealPlanMealRepository, stockAdjustmentRepository);
            const orders = [];
            // Dates
            const deliveryDates = subscriptionData.deliveryDates;
            const kitchenDates = subscriptionData.kitchenDates;
            const mealsPerDay = Number(metaData.mealsPerDay ?? subscriptionData.mealsPerday ?? 1);
            for (let i = 0; i < deliveryDates.length; i++) {
                const deliveryDate = deliveryDates[i];
                const kitchenDate = kitchenDates[i];
                let selectedMealsPerDay = [];
                const isPM = String(subscriptionData.deliveryWindow ?? "").toUpperCase() === "PM";
                const menuDate = isPM
                    ? luxon_1.DateTime.fromISO(kitchenDate, { zone: "Asia/Manila" })
                        .plus({ days: 1 })
                        .toISODate()
                    : deliveryDate;
                const daySlots = await this.mealPlanService.getPublishedDaySlots(String(subscriptionData.mealPlanId), menuDate ?? "");
                if (!daySlots || daySlots.length === 0) {
                    continue;
                }
                if (subscriptionData.mealPlanName === "High Protein Plan") {
                    selectedMealsPerDay = (0, meal_plan_utils_1.pickSlotsForMealsPerDayHighProteinPlan)(daySlots, mealsPerDay);
                }
                else {
                    // Default to Life Style Plan slot picking for all other plans
                    selectedMealsPerDay = (0, meal_plan_utils_1.pickSlotsForMealsPerDayLifeStylePlan)(daySlots, mealsPerDay);
                }
                const meals = await Promise.all(selectedMealsPerDay.map(async (s) => ({
                    slot: s.slot,
                    snapshot: await inventoryService.buildMealSnapShot(String(s.mealId), String(subscriptionData.mealPlanId)),
                })));
                const filter = { subscriptionId: subscriptionData._id, deliveryDate };
                const update = {
                    $set: {
                        userId: subscriptionData.userId,
                        subscriptionId: subscriptionData._id,
                        saleTransactionId: saleTransactionData._id,
                        addressId: saleTransactionData.addressId,
                        mealPlanName: subscriptionData.mealPlanName,
                        deliveryDate,
                        deliveryWindow: subscriptionData.deliveryWindow,
                        deliveryType: subscriptionData.deliveryType,
                        deliveryArea: metaData.deliveryArea,
                        orderStatus: orders_types_1.OrderStatus.Scheduled,
                        paymentIntentId: saleTransactionData.paymentIntentId,
                        kitchenDate,
                        meals,
                        customerNotes: metaData.customerNotes,
                        numberOfMeals: metaData.mealsPerDay,
                        calories: metaData.calories,
                    },
                    $setOnInsert: {
                        createdFrom: "checkout_webhook",
                    },
                };
                const order = await this.orderRepository.findOrCreate({
                    filter,
                    update,
                    session,
                });
                orders.push(order);
            }
            return orders;
        };
        this.getTableOrdersData = async ({ kitchenDate, deliveryArea, deliveryWindow, customerNotes, pageIndex, pageSize, }) => {
            const query = {
                orderStatus: {
                    $nin: [orders_types_1.OrderStatus.Cancelled],
                },
            };
            if (kitchenDate) {
                query.kitchenDate = (0, date_orders_utils_1.parseEncodedQueryDateToISO)(kitchenDate);
            }
            if (deliveryArea && typeof deliveryArea === "string") {
                query.deliveryArea = deliveryArea;
            }
            if (deliveryWindow && typeof deliveryWindow === "string") {
                query.deliveryWindow = deliveryWindow;
            }
            if (customerNotes === "with_notes") {
                query.customerNotes = { $nin: [null, ""] };
            }
            else if (customerNotes === "without_notes") {
                query.customerNotes = { $in: [null, ""] };
            }
            const options = {
                select: "saleTransactionId mealPlanName orderStatus deliveryType deliveryWindow createdAt updatedAt kitchenDate deliveryDate deliveryArea customerNotes",
                populate: {
                    path: "saleTransactionId",
                    select: "customerName",
                },
                lean: true,
            };
            const ordersData = await this.orderCrud.findPaginatedData({
                filter: query,
                pageIndex,
                pageSize,
                sort: { createdAt: 1 },
                options,
            });
            const aggregatedIngredientsData = await kitchenStockService.aggregateKitchenIngredientsService({
                kitchenDateISO: (0, date_orders_utils_1.parseEncodedQueryDateToISO)(kitchenDate) ?? "",
                deliveryArea,
                deliveryWindow,
                customerNotes,
            });
            return {
                ordersData,
                aggregatedIngredientsData: {
                    rows: aggregatedIngredientsData,
                    totalCount: aggregatedIngredientsData.length,
                },
            };
        };
        this.createSubscriptionService = async ({ metaData, saleTransactionData, session, }) => {
            const rawStartDate = metaData.startDate ?? luxon_1.DateTime.now().setZone("Asia/Manila").toISODate();
            const startDate = (0, date_orders_utils_1.checkDateMondayISO)(rawStartDate, false);
            const days = Number(metaData.days ?? 1);
            const endDate = (0, date_orders_utils_1.computeEndDateISO)(startDate, days);
            const deliveryKitchenDates = (0, date_orders_utils_1.computeDeliveryDatesWithKitchen)(startDate, metaData.deliveryWindow, endDate);
            const deliveryDates = deliveryKitchenDates.map((d) => d.deliveryDate);
            const kitchenDates = deliveryKitchenDates.map((d) => d.kitchenDate);
            const filter = { saleTransactionId: saleTransactionData._id };
            const update = {
                $set: {
                    userId: metaData.userId,
                    mealPlanId: metaData.mealPlanId,
                    mealPlanName: metaData.mealPlanName,
                    mealsPerDay: metaData.mealsPerDay,
                    calories: metaData.calories,
                    quantity: metaData.quantity,
                    startDate,
                    endDate,
                    daysOccurences: days,
                    deliveryWindow: metaData.deliveryWindow,
                    deliveryType: metaData.deliveryType,
                    subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
                    deliveryDates,
                    kitchenDates,
                },
                $setOnInsert: {
                    createdFrom: "checkout_webhook",
                },
            };
            const subscription = await this.subscriptionRepository.updateOrCreateSubscription({
                filter,
                update,
                session,
            });
            return subscription;
        };
        this.getAllCustomerSubscriptions = async (userId) => {
            const options = {
                select: "_id createdAt startDate endDate mealPlanName daysOccurences subscriptionStatus deliveryType deliveryWindow calories saleTransactionId",
                populate: {
                    path: "saleTransactionId",
                    select: "amount metadata.address metadata.label metadata.customerNotes",
                },
                lean: true,
            };
            const subscriptions = await this.subscriptionCrud.findAllDataInCollection({
                filter: {
                    userId,
                },
                options,
            });
            (0, appAssert_utils_1.default)(subscriptions !== null && subscriptions !== undefined, httpStatusCode_1.NOT_FOUND, "Failed to get all of the subscriptions.");
            return {
                subscriptions,
            };
        };
        this.getOrdersSubscription = async (subscriptionId, ownerId) => {
            if (ownerId) {
                const subscription = await this.subscriptionCrud.findOne({
                    filter: { _id: subscriptionId, userId: ownerId },
                    options: { select: "_id", lean: true },
                });
                (0, appAssert_utils_1.default)(subscription, httpStatusCode_1.NOT_FOUND, "Subscription not found.");
            }
            const options = {
                select: "_id orderStatus kitchenDate deliveryDate",
                lean: true,
            };
            const orders = await this.orderCrud.findAllDataInCollection({
                filter: {
                    subscriptionId,
                },
                options,
            });
            (0, appAssert_utils_1.default)(orders !== null && orders !== undefined, httpStatusCode_1.NOT_FOUND, "Failed to get all of the orders.");
            return {
                orders,
            };
        };
        /**
         * Returns active subscription counts grouped by week start date (Monday),
         * only for weeks from today onward.
         */
        this.getActiveSubscriptionCountsByWeek = async () => {
            const now = new Date();
            // Start from the beginning of today
            now.setHours(0, 0, 0, 0);
            return this.subscriptionRepository.countActiveSubscriptionsByWeek(now);
        };
        this.cancelSubscription = async (subscriptionId) => {
            // Update subscription status to cancelled
            const subscription = await this.subscriptionRepository.updateById({
                id: subscriptionId,
                update: { subscriptionStatus: orders_types_1.SubscriptionStatus.Cancelled },
                options: { new: true },
            });
            (0, appAssert_utils_1.default)(subscription, httpStatusCode_1.NOT_FOUND, "Subscription not found.");
            // Release the weekly slot so another customer can subscribe
            const weekStart = subscription.startDate.toISOString().split("T")[0];
            await (0, weekly_slot_services_1.releaseWeeklySlot)(weekStart);
            // Cancel all scheduled orders for this subscription
            await this.orderRepository.updateMany({
                filter: {
                    subscriptionId,
                    orderStatus: orders_types_1.OrderStatus.Scheduled,
                },
                update: {
                    orderStatus: orders_types_1.OrderStatus.Cancelled,
                },
            });
            return subscription;
        };
        this.getAllSubscriptionsWithUsers = async (params) => {
            const { page, limit, search, mealPlanName, subscriptionStatus } = params;
            const pageIndex = page - 1;
            const filter = {};
            if (mealPlanName) {
                filter.mealPlanName = mealPlanName;
            }
            if (subscriptionStatus) {
                filter.subscriptionStatus = subscriptionStatus;
            }
            const { rows, totalCount } = await this.subscriptionCrud.findPaginatedData({
                filter,
                pageIndex,
                pageSize: limit,
                sort: { createdAt: -1 },
                options: {
                    lean: true,
                    populate: [
                        {
                            path: "userId",
                            select: "_id email verified role createdAt updatedAt",
                        },
                        {
                            path: "saleTransactionId",
                            select: "customerName",
                        },
                    ],
                },
            });
            let subscriptions = rows;
            if (search) {
                const searchRegex = new RegExp(search, "i");
                subscriptions = subscriptions.filter((sub) => {
                    const emailMatch = sub.userId &&
                        typeof sub.userId === "object" &&
                        searchRegex.test(sub.userId.email);
                    const nameMatch = sub.saleTransactionId &&
                        typeof sub.saleTransactionId === "object" &&
                        sub.saleTransactionId.customerName &&
                        searchRegex.test(sub.saleTransactionId.customerName);
                    return emailMatch || nameMatch;
                });
            }
            return {
                subscriptions,
                pagination: {
                    total: totalCount,
                    page,
                    limit,
                    totalPages: Math.ceil(totalCount / limit),
                },
            };
        };
        this.orderCrud = new BaseService_1.default(orderRepository);
        this.subscriptionCrud = new BaseService_1.default(subscriptionRepository);
        this.kitchenStockCrud = new BaseService_1.default(kitchenStockRepository);
    }
}
exports.default = OrderService;
