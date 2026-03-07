"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const notification_types_1 = require("../../types/notification.types");
const mongoose_1 = __importDefault(require("mongoose"));
const inventory_utils_1 = require("../../../../modules/inventory/utils/inventory.utils");
class NotificationHandler {
    constructor(notificationService) {
        this.notificationService = notificationService;
    }
    async createStockAlert({ itemId, itemName, notificationType, status, priority, currentStock, twoWeekDemand, safetyBuffer, totalNeeded, shortage, recommendedOrder, unit, daysUntilStockout, ordersAffected, previousPriority, message, }) {
        const metadata = {
            itemId: new mongoose_1.default.Types.ObjectId(itemId),
            itemName: itemName,
            currentStock: currentStock,
            recommendedOrder: recommendedOrder,
            shortage: shortage,
            daysUntilStockout,
            twoWeekDemand,
            safetyBuffer,
            totalNeeded,
            unit,
            ordersAffected,
            ...(previousPriority ? { previousPriority } : {}),
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Stock,
            type: notificationType,
            priority,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: (0, inventory_utils_1.generateAlertStockTitle)(priority, itemName),
            message,
            metadata,
            actionUrl: `/admin/inventory/item-library`,
            actionLabel: "View Item",
            status,
        });
    }
    /**
     * Create notification when a new customer subscribes
     */
    async createCustomerSubscriptionNotification({ customerId, customerName, customerEmail, subscriptionType, startDate, }) {
        const metadata = {
            customerId,
            customerName,
            customerEmail,
            subscriptionType,
            startDate,
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Subscription,
            type: "new_subscription",
            priority: notification_types_1.NotificationPriority.Medium,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: `New Subscription: ${customerName}`,
            message: `${customerName} has subscribed to the ${subscriptionType} plan starting ${startDate}.`,
            metadata,
            actionUrl: `/admin/customers`,
            actionLabel: "View Customer",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create notification when a customer requests cancellation
     */
    async createCancellationRequestNotification({ customerId, customerName, customerEmail, notificationId, subscriptionType, reason, requestedAt, }) {
        const metadata = {
            customerId,
            customerName,
            customerEmail,
            notificationId,
            subscriptionType,
            reason,
            requestedAt,
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Subscription,
            type: "cancellation_request",
            priority: notification_types_1.NotificationPriority.High,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: `Cancellation Request: ${customerName}`,
            message: `${customerName} has requested to cancel their ${subscriptionType} subscription.${reason ? ` Reason: ${reason}` : ""}`,
            metadata,
            actionUrl: `/admin/my-orders/cancellations/${notificationId}`,
            actionLabel: "Review Request",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create reminder notification to publish new weekly menu
     */
    async createWeeklyMenuReminderNotification({ weekStartDate, weekEndDate, daysUntilDeadline, }) {
        const metadata = {
            weekStartDate,
            weekEndDate,
            daysUntilDeadline,
        };
        const priority = daysUntilDeadline <= 1
            ? notification_types_1.NotificationPriority.Critical
            : daysUntilDeadline <= 3
                ? notification_types_1.NotificationPriority.High
                : notification_types_1.NotificationPriority.Medium;
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.System,
            type: "weekly_menu_reminder",
            priority,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: "Weekly Menu Publication Reminder",
            message: `Reminder: Please publish the weekly menu for ${weekStartDate} - ${weekEndDate}. ${daysUntilDeadline} day(s) remaining until deadline.`,
            metadata,
            actionUrl: "/admin/weekly-menu-builder/create-menu",
            actionLabel: "Publish Menu",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    async createStockDeductionNotification({ kitchenDate, status, ingredientsDeducted, shortages, }) {
        const isCompleted = status === "completed";
        const metadata = {
            kitchenDate,
            status,
            ...(ingredientsDeducted !== undefined ? { ingredientsDeducted } : {}),
            ...(shortages?.length ? { shortages } : {}),
        };
        const title = isCompleted
            ? `Stock Deduction Completed: ${kitchenDate}`
            : `Stock Deduction Failed: ${kitchenDate}`;
        const message = isCompleted
            ? `End-of-day stock deduction ran successfully for ${kitchenDate}. ${ingredientsDeducted} ingredient(s) deducted from inventory.`
            : `End-of-day stock deduction failed for ${kitchenDate} due to insufficient stock. Shortages: ${shortages?.join(", ") ?? "unknown"}.`;
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Stock,
            type: "stock_deduction",
            priority: isCompleted
                ? notification_types_1.NotificationPriority.Low
                : notification_types_1.NotificationPriority.High,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title,
            message,
            metadata,
            actionUrl: `/admin/inventory/item-library`,
            actionLabel: isCompleted ? "View Inventory" : "Review Stock",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create notification when backfilling orders for a meal plan week
     */
    async createBackfillOrderNotification({ mealPlanId, weekStartISO, status, ordersCreated, ordersAttempted, errors, }) {
        const metadata = {
            mealPlanId,
            weekStartISO,
            status,
            ordersCreated,
            ordersAttempted,
            ...(errors?.length ? { errors } : {}),
        };
        const isCompleted = status === "completed";
        const isPartial = status === "partial";
        const title = isCompleted
            ? `Order Backfill Completed: ${weekStartISO}`
            : isPartial
                ? `Order Backfill Partially Completed: ${weekStartISO}`
                : `Order Backfill Failed: ${weekStartISO}`;
        const message = isCompleted
            ? `Backfill completed successfully for week starting ${weekStartISO}. ${ordersCreated} of ${ordersAttempted} order(s) created.`
            : isPartial
                ? `Backfill partially completed for week starting ${weekStartISO}. ${ordersCreated} of ${ordersAttempted} order(s) created.${errors?.length ? ` Errors: ${errors.join(", ")}` : ""}`
                : `Backfill failed for week starting ${weekStartISO}. 0 of ${ordersAttempted} order(s) created.${errors?.length ? ` Errors: ${errors.join(", ")}` : ""}`;
        const priority = isCompleted
            ? notification_types_1.NotificationPriority.Low
            : isPartial
                ? notification_types_1.NotificationPriority.Medium
                : notification_types_1.NotificationPriority.High;
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Order,
            type: "backfill_orders",
            priority,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title,
            message,
            metadata,
            actionUrl: `/admin/daily-kitchen-view`,
            actionLabel: "View Orders",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create notification when a customer submits a contact us / feedback form
     */
    async createCustomerFeedbackNotification({ customerId, customerName, customerEmail, subject, message, submittedAt, }) {
        const metadata = {
            customerName,
            customerEmail,
            subject,
            message,
            submittedAt,
            ...(customerId ? { customerId } : {}),
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.System,
            type: "customer_feedback",
            priority: notification_types_1.NotificationPriority.Medium,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: `New Feedback from ${customerName}: ${subject}`,
            message: `${customerName} (${customerEmail}) submitted a message via Contact Us on ${submittedAt}. Subject: "${subject}".`,
            metadata,
            actionUrl: `/admin/customers`,
            actionLabel: "View Feedback",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create notification when a payment fails.
     * Notifies all admins so they can follow up with the customer.
     */
    async createPaymentFailedNotification({ paymentEventId, paymentId, customerName, customerEmail, failedCode, failedMessage, amount, currency, }) {
        const metadata = {
            paymentEventId,
            paymentId,
            customerName,
            customerEmail,
            failedCode,
            failedMessage,
            ...(amount != null ? { amount } : {}),
            ...(currency ? { currency } : {}),
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Payment,
            type: "payment_failed",
            priority: notification_types_1.NotificationPriority.High,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: `Payment Failed: ${customerName}`,
            message: `Payment for ${customerName} (${customerEmail}) failed. Reason: ${failedMessage}. Code: ${failedCode}.`,
            metadata,
            actionUrl: `/admin/sales`,
            actionLabel: "View Transactions",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
    /**
     * Create notification when a delivery fails for the second time (on-hold).
     * Notifies admins that manual cancellation is required.
     */
    async createOnHoldSecondAttemptNotification({ taskId, customerName, customerEmail, deliveryDate, originalDeliveryDate, holdReason, mealPlanName, }) {
        const metadata = {
            taskId,
            customerName,
            customerEmail,
            deliveryDate,
            originalDeliveryDate,
            holdAttempts: 2,
            holdReason,
            mealPlanName,
        };
        return await this.notificationService.createNotification({
            category: notification_types_1.NotificationCategory.Delivery,
            type: "on_hold_second_attempt",
            priority: notification_types_1.NotificationPriority.Critical,
            recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
            title: `Second Failed Delivery: ${customerName}`,
            message: `Delivery for ${customerName} (${mealPlanName}) has failed for the second time. Original date: ${originalDeliveryDate}. ${holdReason ? `Reason: ${holdReason}. ` : ""}Manual cancellation of the order and subscription is required.`,
            metadata,
            actionUrl: `/admin/my-orders?tab=on-hold`,
            actionLabel: "Review On-Hold Orders",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
}
exports.default = NotificationHandler;
