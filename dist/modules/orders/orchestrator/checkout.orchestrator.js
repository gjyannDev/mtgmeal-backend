"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleProcessFailedPayment = exports.handleCheckoutProcessPaid = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const sales_services_1 = __importDefault(require("../../sales/services/sales.services"));
const sale_transactions_model_1 = __importDefault(require("../../sales/models/sale-transactions.model"));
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
const app_settings_model_1 = __importDefault(require("../../../modules/user/models/app-settings.model"));
const subscription_model_1 = __importDefault(require("../../../modules/orders/models/subscription.model"));
const orders_types_1 = require("../../../modules/orders/types/orders.types");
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
    // Idempotency pre-check: skip if this event was already processed
    const existingTransaction = await sale_transactions_model_1.default.findOne({
        paymentEventId,
    }).lean();
    if (existingTransaction) {
        logs_utils_1.logger.info("Payment event %s already processed (transaction %s) — skipping duplicate", paymentEventId, existingTransaction._id.toString());
        return { skipped: true, reason: "duplicate_event" };
    }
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
            // Safety check: verify slot capacity inside transaction
            const weekStart = sessionData.metadata.startDate;
            const settings = await app_settings_model_1.default.findOne({}).lean();
            const maxPerWeek = settings?.subscriptionSettings?.maxActiveSubscriptionsPerWeek ?? 500;
            const activeCountResult = await subscription_model_1.default.aggregate([
                {
                    $match: {
                        subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
                        startDate: new Date(weekStart),
                    },
                },
                { $group: { _id: null, count: { $sum: "$quantity" } } },
            ]).session(session);
            const currentCount = activeCountResult[0]?.count ?? 0;
            (0, appAssert_utils_1.default)(currentCount < maxPerWeek, httpStatusCode_1.BAD_REQUEST, `Week ${weekStart} is at full capacity (${currentCount}/${maxPerWeek}). Subscription cannot be created.`);
            // 2) Create subscription
            const subscription = await orderService.createSubscriptionService({
                metaData: sessionData.metadata,
                saleTransactionData: saleTransaction,
                session,
            });
            (0, appAssert_utils_1.default)(subscription, httpStatusCode_1.NOT_FOUND, "Failed to create subscription");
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
        // Send notification + email AFTER transaction commits.
        // Guard with `created` to prevent duplicates from concurrent jobs that both pass
        // the idempotency pre-check before either one commits (race condition). Only the
        // job that actually inserted the new SaleTransaction (created=true) should fire
        // side effects; the other job updated an existing doc and must skip them.
        const user = created
            ? await userRepository.findById({
                id: subscription.userId.toString(),
                options: { select: "email", lean: true },
            })
            : null;
        if (user) {
            try {
                await notificationHandler.createCustomerSubscriptionNotification({
                    customerId: subscription.userId.toString(),
                    customerName: sessionData.billing.name,
                    customerEmail: user.email || sessionData.billing.email,
                    subscriptionType: subscription.mealPlanName,
                    startDate: subscription.startDate.toISOString().split("T")[0],
                });
                const { error } = await (0, email_services_1.sendEmailWithReact)({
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
                logs_utils_1.logger.warn("Failed to send subscription notification/email: %s", notifError?.message ?? notifError);
            }
        }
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
/**
 * Handle failed payment events from PayMongo webhook.
 * - Updates existing sale transaction status to "failed" (if found)
 * - Notifies admins via notification system
 * - Sends failure email to the customer
 */
const handleProcessFailedPayment = async ({ paymentEventId, paymentId, failedCode, failedMessage, customerEmail, customerName, amount, currency, }) => {
    logs_utils_1.logger.info("Processing failed payment — event=%s paymentId=%s code=%s", paymentEventId, paymentId, failedCode ?? "unknown");
    // Update sale transaction status if one exists for this payment
    let saleTransaction = null;
    if (paymentId) {
        saleTransaction = await sale_transactions_model_1.default.findOneAndUpdate({ paymentId }, { $set: { status: "failed" } }, { new: true }).lean();
        if (saleTransaction) {
            logs_utils_1.logger.info("Marked sale transaction %s as failed (paymentId=%s)", saleTransaction._id.toString(), paymentId);
        }
        else {
            logs_utils_1.logger.warn("No existing sale transaction found for paymentId=%s — payment may have failed before checkout completed", paymentId);
        }
    }
    // Notify admins about the failed payment
    try {
        await notificationHandler.createPaymentFailedNotification({
            paymentEventId,
            paymentId: paymentId ?? "unknown",
            customerName: customerName ?? saleTransaction?.customerName ?? "Unknown",
            customerEmail: customerEmail ?? saleTransaction?.customerEmail ?? "unknown",
            failedCode: failedCode ?? "unknown",
            failedMessage: failedMessage ?? "Payment processing failed",
            amount: amount ?? saleTransaction?.amount,
            currency: currency ?? saleTransaction?.currency ?? "PHP",
        });
    }
    catch (notifError) {
        logs_utils_1.logger.warn("Failed to create payment-failed notification: %s", notifError?.message ?? notifError);
    }
    // Send failure email to customer
    const recipientEmail = customerEmail ?? saleTransaction?.customerEmail ?? null;
    if (recipientEmail) {
        try {
            await (0, email_services_1.sendEmailWithReact)({
                to: recipientEmail,
                subject: "Payment Failed — Action Required",
                react: (0, templates_1.PaymentFailedTemplate)({
                    customerName: customerName ??
                        saleTransaction?.customerName ??
                        recipientEmail.split("@")[0],
                    failedMessage: failedMessage ?? "Your payment could not be processed.",
                    amount: amount ?? saleTransaction?.amount,
                    currency: currency ?? saleTransaction?.currency ?? "PHP",
                }),
            });
        }
        catch (emailError) {
            logs_utils_1.logger.warn("Failed to send payment-failed email to %s: %s", recipientEmail, emailError?.message ?? emailError);
        }
    }
    else {
        logs_utils_1.logger.warn("No customer email available for failed payment event %s — skipping email", paymentEventId);
    }
    logs_utils_1.logger.info("Finished processing failed payment event %s", paymentEventId);
};
exports.handleProcessFailedPayment = handleProcessFailedPayment;
