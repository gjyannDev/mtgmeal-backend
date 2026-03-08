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
const notification_handler_1 = __importDefault(require("../../modules/notifications/services/handlers/notification.handler"));
const notification_repository_1 = __importDefault(require("../../modules/notifications/repository/notification.repository"));
const notification_services_1 = __importDefault(require("../../modules/notifications/services/notification.services"));
const sse_instance_1 = require("../../modules/notifications/config/sse.instance");
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const subscription_repository_1 = __importDefault(require("../../modules/orders/repository/subscription.repository"));
const orders_services_1 = __importDefault(require("../../modules/orders/services/orders.services"));
const orders_types_1 = require("../../modules/orders/types/orders.types");
const sales_repository_1 = require("../../modules/sales/repository/sales.repository");
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const appAssert_utils_1 = __importDefault(require("../../utils/appAssert.utils"));
const luxon_1 = require("luxon");
const subscriptionRepository = new subscription_repository_1.default();
const orderRepository = new order_repository_1.default();
const mealPlanRepository = new meal_plan_repository_1.default();
const weeklyMenuRepository = new weekly_menu_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const salesRepository = new sales_repository_1.SalesRepository();
const mealPlanService = new meal_plan_services_1.default(mealPlanRepository, weeklyMenuRepository);
const orderService = new orders_services_1.default(orderRepository, subscriptionRepository, mealPlanService, kitchenStockRepository);
const notificationRepository = new notification_repository_1.default();
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const notificationHandler = new notification_handler_1.default(notificationService);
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
    let ordersAttempted = 0;
    let ordersCreated = 0;
    const errors = [];
    for (const sub of subscription) {
        // Fetch deliveryArea from the SaleTransaction metadata — it is not stored
        // on the subscription document itself.
        const saleTx = await salesRepository.findById({
            id: String(sub.saleTransactionId),
            options: { lean: true },
        });
        const deliveryArea = saleTx?.metadata?.deliveryArea ?? "";
        // For each deliveryDate in the subscription within week
        const dates = (sub.deliveryDates ?? []).filter((d) => d >= weekStart.toISODate() && d <= weekEnd);
        for (const deliveryDate of dates) {
            const existing = await orderRepository.findOne({
                filter: { subscriptionId: sub._id, deliveryDate },
                options: { lean: true },
            });
            // Only skip if an existing order already has meals filled.
            // If the order exists but meals are empty (created earlier), we should
            // allow backfill to populate the meals.
            if (existing &&
                Array.isArray(existing.meals) &&
                existing.meals.length > 0)
                continue;
            // Find the matching kitchenDate for this deliveryDate
            const dateIndex = (sub.deliveryDates ?? []).indexOf(deliveryDate);
            const kitchenDate = (sub.kitchenDates ?? [])[dateIndex] ?? deliveryDate;
            // Pass only the single missing date so createOrdersService processes just this one
            const singleDateSub = {
                ...sub,
                deliveryDates: [deliveryDate],
                kitchenDates: [kitchenDate],
            };
            ordersAttempted++;
            try {
                await orderService.createOrdersService({
                    subscriptionData: singleDateSub,
                    saleTransactionData: {
                        _id: sub.saleTransactionId,
                        addressId: sub.addressId,
                        paymentIntentId: "backfill",
                    },
                    sessionData: {
                        metadata: {
                            mealsPerDay: sub.mealsPerday,
                            calories: sub.calories,
                            deliveryArea,
                            customerNotes: sub.customerNotes ?? "",
                        },
                        line_items: [],
                    },
                    session: null,
                });
                ordersCreated++;
            }
            catch (err) {
                errors.push(`sub:${sub._id} date:${deliveryDate} — ${err?.message ?? "unknown error"}`);
            }
        }
    }
    const status = ordersCreated === 0 && ordersAttempted > 0
        ? "failed"
        : errors.length > 0
            ? "partial"
            : "completed";
    await notificationHandler.createBackfillOrderNotification({
        mealPlanId,
        weekStartISO,
        status,
        ordersCreated,
        ordersAttempted,
        ...(errors.length ? { errors } : {}),
    });
});
