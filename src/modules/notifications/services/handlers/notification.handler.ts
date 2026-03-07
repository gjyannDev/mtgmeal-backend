import NotificationService from "@/modules/notifications/services/notification.services";
import {
  BackfillOrderNotificationMetadata,
  CancellationRequestNotificationMetadata,
  CreateBackfillOrderNotificationParams,
  CreateCancellationRequestNotificationParams,
  CreateCustomerFeedbackNotificationParams,
  CreateOnHoldSecondAttemptNotificationParams,
  CreatePaymentFailedNotificationParams,
  CreateStockAlertParams,
  CreateStockDeductionNotificationParams,
  CreateSubscriptionNotificationParams,
  CreateWeeklyMenuReminderNotificationParams,
  CustomerFeedbackNotificationMetadata,
  NotificationCategory,
  NotificationPriority,
  NotificationRecipientType,
  NotificationStatus,
  OnHoldDeliveryNotificationMetadata,
  PaymentFailedNotificationMetadata,
  StockDeductionNotificationMetadata,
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
    previousPriority,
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
      ...(previousPriority ? { previousPriority } : {}),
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
    notificationId,
    subscriptionType,
    reason,
    requestedAt,
  }: CreateCancellationRequestNotificationParams) {
    const metadata: CancellationRequestNotificationMetadata = {
      customerId,
      customerName,
      customerEmail,
      notificationId,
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
      actionUrl: `/admin/my-orders/cancellations/${notificationId}`,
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

  async createStockDeductionNotification({
    kitchenDate,
    status,
    ingredientsDeducted,
    shortages,
  }: CreateStockDeductionNotificationParams) {
    const isCompleted = status === "completed";

    const metadata: StockDeductionNotificationMetadata = {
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
      category: NotificationCategory.Stock,
      type: "stock_deduction",
      priority: isCompleted
        ? NotificationPriority.Low
        : NotificationPriority.High,
      recipientType: NotificationRecipientType.AllAdmins,
      title,
      message,
      metadata,
      actionUrl: `/admin/inventory/item-library`,
      actionLabel: isCompleted ? "View Inventory" : "Review Stock",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create notification when backfilling orders for a meal plan week
   */
  async createBackfillOrderNotification({
    mealPlanId,
    weekStartISO,
    status,
    ordersCreated,
    ordersAttempted,
    errors,
  }: CreateBackfillOrderNotificationParams) {
    const metadata: BackfillOrderNotificationMetadata = {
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
      ? NotificationPriority.Low
      : isPartial
        ? NotificationPriority.Medium
        : NotificationPriority.High;

    return await this.notificationService.createNotification({
      category: NotificationCategory.Order,
      type: "backfill_orders",
      priority,
      recipientType: NotificationRecipientType.AllAdmins,
      title,
      message,
      metadata,
      actionUrl: `/admin/daily-kitchen-view`,
      actionLabel: "View Orders",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create notification when a customer submits a contact us / feedback form
   */
  async createCustomerFeedbackNotification({
    customerId,
    customerName,
    customerEmail,
    subject,
    message,
    submittedAt,
  }: CreateCustomerFeedbackNotificationParams) {
    const metadata: CustomerFeedbackNotificationMetadata = {
      customerName,
      customerEmail,
      subject,
      message,
      submittedAt,
      ...(customerId ? { customerId } : {}),
    };

    return await this.notificationService.createNotification({
      category: NotificationCategory.System,
      type: "customer_feedback",
      priority: NotificationPriority.Medium,
      recipientType: NotificationRecipientType.AllAdmins,
      title: `New Feedback from ${customerName}: ${subject}`,
      message: `${customerName} (${customerEmail}) submitted a message via Contact Us on ${submittedAt}. Subject: "${subject}".`,
      metadata,
      actionUrl: `/admin/customers`,
      actionLabel: "View Feedback",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create notification when a payment fails.
   * Notifies all admins so they can follow up with the customer.
   */
  async createPaymentFailedNotification({
    paymentEventId,
    paymentId,
    customerName,
    customerEmail,
    failedCode,
    failedMessage,
    amount,
    currency,
  }: CreatePaymentFailedNotificationParams) {
    const metadata: PaymentFailedNotificationMetadata = {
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
      category: NotificationCategory.Payment,
      type: "payment_failed",
      priority: NotificationPriority.High,
      recipientType: NotificationRecipientType.AllAdmins,
      title: `Payment Failed: ${customerName}`,
      message: `Payment for ${customerName} (${customerEmail}) failed. Reason: ${failedMessage}. Code: ${failedCode}.`,
      metadata,
      actionUrl: `/admin/sales`,
      actionLabel: "View Transactions",
      status: NotificationStatus.Unread,
    });
  }

  /**
   * Create notification when a delivery fails for the second time (on-hold).
   * Notifies admins that manual cancellation is required.
   */
  async createOnHoldSecondAttemptNotification({
    taskId,
    customerName,
    customerEmail,
    deliveryDate,
    originalDeliveryDate,
    holdReason,
    mealPlanName,
  }: CreateOnHoldSecondAttemptNotificationParams) {
    const metadata: OnHoldDeliveryNotificationMetadata = {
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
      category: NotificationCategory.Delivery,
      type: "on_hold_second_attempt",
      priority: NotificationPriority.Critical,
      recipientType: NotificationRecipientType.AllAdmins,
      title: `Second Failed Delivery: ${customerName}`,
      message: `Delivery for ${customerName} (${mealPlanName}) has failed for the second time. Original date: ${originalDeliveryDate}. ${holdReason ? `Reason: ${holdReason}. ` : ""}Manual cancellation of the order and subscription is required.`,
      metadata,
      actionUrl: `/admin/my-orders?tab=on-hold`,
      actionLabel: "Review On-Hold Orders",
      status: NotificationStatus.Unread,
    });
  }
}
