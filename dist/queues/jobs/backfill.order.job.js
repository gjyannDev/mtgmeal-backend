"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../constants/httpStatusCode");
const kitchen_stock_repository_1 = __importDefault(require("../../modules/inventory/repository/kitchen.stock.repository"));
const meal_plan_repository_1 = __importDefault(require("../../modules/meal-plans/repository/meal.plan.repository"));
const weekly_menu_repository_1 = __importDefault(require("../../modules/meal-plans/repository/weekly.menu.repository"));
const meal_plan_services_1 = __importDefault(require("../../modules/meal-plans/services/meal.plan.services"));
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const subscription_repository_1 = __importDefault(require("../../modules/orders/repository/subscription.repository"));
const orders_services_1 = __importDefault(require("../../modules/orders/services/orders.services"));
const orders_types_1 = require("../../modules/orders/types/orders.types");
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const appAssert_utils_1 = __importDefault(require("../../utils/appAssert.utils"));
const luxon_1 = require("luxon");
const subscriptionRepository = new subscription_repository_1.default();
const orderRepository = new order_repository_1.default();
const mealPlanRepository = new meal_plan_repository_1.default();
const weeklyMenuRepository = new weekly_menu_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const mealPlanService = new meal_plan_services_1.default(mealPlanRepository, weeklyMenuRepository);
const orderService = new orders_services_1.default(orderRepository, subscriptionRepository, mealPlanService, kitchenStockRepository);
agenda_client_1.default.define("backfill missing orders", { concurrency: 5 }, async (job) => {
    const { mealPlanId, weekStartISO } = job.attrs
        .data;
    const weekStart = luxon_1.DateTime.fromISO(weekStartISO, { zone: "Asia/Manila" });
    (0, appAssert_utils_1.default)(weekStart.isValid, httpStatusCode_1.NOT_FOUND, `Invalid weekStartISO: ${weekStartISO}`);
    const weekEnd = weekStart.plus({ days: 4 }).toISODate();
    (0, appAssert_utils_1.default)(weekEnd !== null, httpStatusCode_1.NOT_FOUND, `Failed to compute weekEnd from weekStartISO: ${weekStartISO}`);
    const subscriptionFilter = {
        mealPlanId,
        subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
        startDate: { $lte: weekEnd },
        endDate: { $gte: weekStart.toISODate() },
    };
    const subscriptionOptions = {
        lean: true,
    };
    const subscription = await subscriptionRepository.findAllDataInCollection({
        filter: subscriptionFilter,
        options: subscriptionOptions,
    });
    for (const sub of subscription) {
        // For each deliveryDate in the subscription within week
        const dates = (sub.deliveryDates ?? []).filter((d) => d >= weekStart.toISODate() && d <= weekEnd);
        for (const deliveryDate of dates) {
            const existing = await orderRepository.findOne({
                filter: { subscriptionId: sub._id, deliveryDate },
                options: { lean: true },
            });
            if (existing)
                continue;
            // Re-run order creation for just this date (no session here; or wrap with BaseService.withTransaction if needed)
            await orderService.createOrdersService({
                subscriptionData: sub,
                saleTransactionData: {
                    _id: sub.saleTransactionId,
                    paymentIntentId: "backfill",
                },
                sessionData: { metadata: {}, line_items: [] },
                session: null,
            });
            // CreateOrdersService will skip if menu missing; otherwise it will create the order
        }
    }
});
