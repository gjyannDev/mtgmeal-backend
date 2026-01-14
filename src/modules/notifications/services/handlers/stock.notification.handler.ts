import NotificationService from "@/modules/notifications/services/notification.services";
import {
  CreateStockAlertParams,
  NotificationCategory,
  NotificationRecipientType,
  StockNotificationMetadata,
} from "../../types/notification.types";
import mongoose from "mongoose";

export default class StockNotificationHandler {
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

    const title =
      priority === "critical"
        ? `🚨 Critical Stock Alert: ${itemName}`
        : `⚠️ Low Stock Alert: ${itemName}`;

    return await this.notificationService.createNotification({
      category: NotificationCategory.Stock,
      type: notificationType,
      priority,
      recipientType: NotificationRecipientType.AllAdmins,
      title,
      message,
      metadata,
      actionUrl: `/inventory/items/${itemId}`,
      actionLabel: "View Item",
      status,
    });
  }
}
