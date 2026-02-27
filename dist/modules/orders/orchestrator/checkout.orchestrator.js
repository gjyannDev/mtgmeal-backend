"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleCheckoutProcessPaid = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const sales_services_1 = __importDefault(require("../../sales/services/sales.services"));
const orders_services_1 = __importDefault(require("../services/orders.services"));
const order_repository_1 = __importDefault(require("../../../modules/orders/repository/order.repository"));
const subscription_repository_1 = __importDefault(require("../../../modules/orders/repository/subscription.repository"));
const meal_plan_services_1 = __importDefault(require("../../../modules/meal-plans/services/meal.plan.services"));
const meal_plan_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/meal.plan.repository"));
const weekly_menu_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/weekly.menu.repository"));
const kitchen_stock_repository_1 = __importDefault(require("../../../modules/inventory/repository/kitchen.stock.repository"));
const notification_handler_1 = __importDefault(require("../../../modules/notifications/services/handlers/notification.handler"));
const notification_services_1 = __importDefault(require("../../../modules/notifications/services/notification.services"));
const notification_repository_1 = __importDefault(require("../../../modules/notifications/repository/notification.repository"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const user_repository_1 = __importDefault(require("../../../modules/user/repository/user.repository"));
const email_services_1 = require("../../../emails/email.services");
const templates_1 = require("../../../emails/templates");
const orderRepository = new order_repository_1.default();
const subscriptionRepository = new subscription_repository_1.default();
const mealPlanRepository = new meal_plan_repository_1.default();
const weeklyMenuRepository = new weekly_menu_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const userRepository = new user_repository_1.default();
const notificationRepository = new notification_repository_1.default();
const mealPlanService = new meal_plan_services_1.default(mealPlanRepository, weeklyMenuRepository);
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const notificationHandler = new notification_handler_1.default(notificationService);
const salesService = new sales_services_1.default();
const orderService = new orders_services_1.default(orderRepository, subscriptionRepository, mealPlanService, kitchenStockRepository);
/**
 * Orchestrator: fully transactional using session.withTransaction
 * - All repository/service calls MUST accept and use the passed `session`
 * - Services must NOT call commitTransaction/abortTransaction/endSession themselves
 */
const handleCheckoutProcessPaid = async ({ sessionData, paymentEventId, paymentId, }) => {
    const session = await mongoose_1.default.startSession();
    try {
        // Guard: metadata must be present (PayMongo webhook payloads omit it)
        (0, appAssert_utils_1.default)(sessionData?.metadata, httpStatusCode_1.BAD_REQUEST, "Checkout session metadata is missing — cannot process payment");
        const result = await session.withTransaction(async () => {
            // 1) Save sale transaction (upsert)
            const { transaction: saleTransaction, created } = await salesService.SaveSaleTransactionService({
                checkoutData: sessionData,
                paymentEventId,
                session,
                paymentId,
            });
            (0, appAssert_utils_1.default)(saleTransaction, httpStatusCode_1.NOT_FOUND, "Failed to create sale transaction");
            // 2) Create subscription
            const subscription = await orderService.createSubscriptionService({
                metaData: sessionData.metadata,
                saleTransactionData: saleTransaction,
                session,
            });
            (0, appAssert_utils_1.default)(subscription, httpStatusCode_1.NOT_FOUND, "Failed to create subscription");
            const user = await userRepository.findById({
                id: subscription.userId.toString(),
                options: { select: "email", lean: true },
            });
            if (user) {
                try {
                    await notificationHandler.createCustomerSubscriptionNotification({
                        customerId: subscription.userId.toString(),
                        customerName: sessionData.billing.name,
                        customerEmail: user.email || sessionData.billing.email,
                        subscriptionType: subscription.mealPlanName,
                        startDate: subscription.startDate.toISOString().split("T")[0],
                    });
                    const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                        to: user.email,
                        subject: "Subscription Successfull!",
                        react: (0, templates_1.WelcomeSubscriptionTemplate)({
                            customerName: user.email.split("@")[0],
                            subscriptionType: subscription.mealPlanName,
                            startDate: subscription.startDate.toISOString().split("T")[0],
                            endDate: subscription.endDate.toISOString().split("T")[0],
                            deliveryWindow: subscription.deliveryWindow,
                            mealsPerDay: subscription.mealsPerday,
                        }),
                    });
                    if (error)
                        console.error(error);
                }
                catch (notifError) {
                    logs_utils_1.logger.warn("Failed to create subscription notification: %s", notifError?.message ?? notifError);
                }
            }
            // 3) Create orders
            const orders = await orderService.createOrdersService({
                subscriptionData: subscription,
                saleTransactionData: saleTransaction,
                sessionData,
                session,
            });
            (0, appAssert_utils_1.default)(orders, httpStatusCode_1.NOT_FOUND, "Failed to create orders");
            return {
                saleTransaction,
                created,
                subscription,
                orders,
            };
        }, {
            readPreference: "primary",
            readConcern: { level: "local" },
            writeConcern: { w: "majority" },
        });
        if (!result) {
            throw new Error("Transaction completed but no result was returned");
        }
        const { saleTransaction, created, subscription, orders } = result;
        logs_utils_1.logger.info("Processed job for paymentIntent=%s created=%s subscription=%s orders=%d", saleTransaction?.paymentIntentId ?? "unknown", created, subscription?._id?.toString() ?? "unknown", Array.isArray(orders) ? orders.length : 0);
        return result;
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to process job: %s", error?.message ?? error);
        throw error;
    }
    finally {
        try {
            session.endSession();
        }
        catch (e) {
            logs_utils_1.logger.warn("Failed to end session cleanly: %s", e?.message ?? e);
        }
    }
};
exports.handleCheckoutProcessPaid = handleCheckoutProcessPaid;
