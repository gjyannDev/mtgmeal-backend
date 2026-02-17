import NotificationService from "@/modules/notifications/services/notification.services";
import {
  CancellationRequestNotificationMetadata,
  CreateCancellationRequestNotificationParams,
  CreateStockAlertParams,
  CreateSubscriptionNotificationParams,
  CreateWeeklyMenuReminderNotificationParams,
  NotificationCategory,
  NotificationPriority,
  NotificationRecipientType,
  NotificationStatus,
  StockNotificationMetadata,
  SubscriptionNotificationMetadata,
  WeeklyMenuReminderNotificationMetadata,
} from "../../types/notification.types";
import mongoose from "mongoose";
import { generateAlertStockTitle } from "@/modules/inventory/utils/inventory.utils";

export default class NotificationHandler {
  constructor(private readonly notificationService: NotificationService) {}

  async createStockAlert({
    itemId,
    itemName,
    notificationType,
    status,
    priority,
    currentStock,
    twoWeekDemand,
    safetyBuffer,
    totalNeeded,
    shortage,
    recommendedOrder,
    unit,
    daysUntilStockout,
    ordersAffected,
    message,
  }: CreateStockAlertParams) {
    const metadata: StockNotificationMetadata = {
      itemId: new mongoose.Types.ObjectId(itemId),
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
    };

    return await this.notificationService.createNotification({
      category: NotificationCategory.Stock,
      type: notificationType,
      priority,
      recipientType: NotificationRecipientType.AllAdmins,
      title: generateAlertStockTitle(priority, itemName),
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
  async createCustomerSubscriptionNotification({
    customerId,
    customerName,
    customerEmail,
    subscriptionType,
    startDate,
  }: CreateSubscriptionNotificationParams) {
    const metadata: SubscriptionNotificationMetadata = {
      customerId,
      customerName,
      customerEmail,
      subscriptionType,
      startDate,
    };

    return await this.notificationService.createNotification({
      category: NotificationCategory.Subscription,
      type: "new_subscription",
      priority: NotificationPriority.Medium,
      recipientType: NotificationRecipientType.AllAdmins,
      title: `New Subscription: ${customerName}`,
      message: `${customerName} has subscribed to the ${subscriptionType} plan starting ${startDate}.`,
      metadata,
      actionUrl: `/admin/customers`,
      actionLabel: "View Customer",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create notification when a customer requests cancellation
   */
  async createCancellationRequestNotification({
    customerId,
    customerName,
    customerEmail,
    subscriptionId,
    subscriptionType,
    reason,
    requestedAt,
  }: CreateCancellationRequestNotificationParams) {
    const metadata: CancellationRequestNotificationMetadata = {
      customerId,
      customerName,
      customerEmail,
      subscriptionId,
      subscriptionType,
      reason,
      requestedAt,
    };

    return await this.notificationService.createNotification({
      category: NotificationCategory.Subscription,
      type: "cancellation_request",
      priority: NotificationPriority.High,
      recipientType: NotificationRecipientType.AllAdmins,
      title: `Cancellation Request: ${customerName}`,
      message: `${customerName} has requested to cancel their ${subscriptionType} subscription.${reason ? ` Reason: ${reason}` : ""}`,
      metadata,
      actionUrl: `/admin/my-orders/cancellations/${subscriptionId}`,
      actionLabel: "Review Request",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create reminder notification to publish new weekly menu
   */
  async createWeeklyMenuReminderNotification({
    weekStartDate,
    weekEndDate,
    daysUntilDeadline,
  }: CreateWeeklyMenuReminderNotificationParams) {
    const metadata: WeeklyMenuReminderNotificationMetadata = {
      weekStartDate,
      weekEndDate,
      daysUntilDeadline,
    };

    const priority =
      daysUntilDeadline <= 1
        ? NotificationPriority.Critical
        : daysUntilDeadline <= 3
          ? NotificationPriority.High
          : NotificationPriority.Medium;

    return await this.notificationService.createNotification({
      category: NotificationCategory.System,
      type: "weekly_menu_reminder",
      priority,
      recipientType: NotificationRecipientType.AllAdmins,
      title: "Weekly Menu Publication Reminder",
      message: `Reminder: Please publish the weekly menu for ${weekStartDate} - ${weekEndDate}. ${daysUntilDeadline} day(s) remaining until deadline.`,
      metadata,
      actionUrl: "/admin/weekly-menu-builder/create-menu",
      actionLabel: "Publish Menu",
      status: NotificationStatus.Unread,
    });
  }
}
