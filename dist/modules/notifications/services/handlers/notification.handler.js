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
            actionUrl: `/admin/inventory`,
            actionLabel: isCompleted ? "View Inventory" : "Review Stock",
            status: notification_types_1.NotificationStatus.Unread,
        });
    }
}
exports.default = NotificationHandler;
