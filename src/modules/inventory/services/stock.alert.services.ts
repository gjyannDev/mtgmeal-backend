import { DateTime } from "luxon";
import mongoose from "mongoose";
import BaseService from "@/shared/BaseService";
import { TwoWeekForecastParams } from "../types/inventory.types";
import { NOT_FOUND } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import {
  INotificationDocument,
  NotificationCategory,
  NotificationStatus,
  NotificationType,
} from "@/modules/notifications/types/notification.types";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { generateStockAlertMessage } from "@/modules/inventory/utils/inventory.utils";

/**
 * Stock Alert Service
 *
 * Purpose: Check inventory levels and create/update notifications
 *
 * Main Flow:
 * 1. Get two-week forecasts for all items
 * 2. For items needing reorder, create/update notifications
 * 3. For items with sufficient stock, dismiss old notifications
 * 4. Provide CRUD operations for notifications
 *
 * This service is the "brain" that decides when to alert admins
 */
export default class StockAlertService {
  private readonly notificationCrud: BaseService<INotificationDocument>;

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly twoWeekForecastService: TwoWeekForecastService,
    private readonly stockNotificationHandler: NotificationHandler,
  ) {
    this.notificationCrud = new BaseService<INotificationDocument>(
      notificationRepository,
    );
  }

  async checkAndCreateStockAlerts(params: TwoWeekForecastParams = {}) {
    console.log("Starting stock alert check...");

    const forecasts =
      await this.twoWeekForecastService.calculateAllItemsForecasts(params);

    let alertsCreated = 0;
    let alertsDismissed = 0;
    const newNotifications: INotificationDocument[] = [];

    for (const forecast of forecasts) {
      const existingNotification =
        await this.notificationRepository.findActiveNotificationForItem(
          forecast.itemId,
        );

      // Create/update alerts for any priority except "good"
      const shouldAlert = forecast.priority !== "good";

      if (shouldAlert) {
        const message = generateStockAlertMessage(forecast);

        const notificationType =
          forecast.priority === "critical"
            ? NotificationType.Critical
            : NotificationType.TwoWeekForecast;

        if (existingNotification) {
          // Dismiss the old notification silently first,
          // then create a fresh one so the MongoDB change stream
          // fires an "insert" event — SSE only delivers on inserts.
          await this.notificationCrud.updateOne({
            filter: { _id: existingNotification._id },
            update: {
              $set: {
                status: NotificationStatus.Dismissed,
                dismissedAt: new Date(),
              },
            },
          });

          const notification =
            await this.stockNotificationHandler.createStockAlert({
              itemId: forecast.itemId,
              itemName: forecast.itemName,
              notificationType,
              status: NotificationStatus.Unread,
              priority: forecast.priority,
              currentStock: forecast.currentStock,
              twoWeekDemand: forecast.twoWeekDemand,
              safetyBuffer: forecast.safetyBuffer,
              totalNeeded: forecast.totalNeeded,
              shortage: forecast.shortage,
              recommendedOrder: forecast.recommendedOrder,
              unit: forecast.unit,
              daysUntilStockout: forecast.daysUntilStockout,
              ordersAffected: forecast.ordersAffected,
              message,
              previousPriority: existingNotification.priority,
            });

          newNotifications.push(notification);
          alertsCreated++;
        } else {
          const notification =
            await this.stockNotificationHandler.createStockAlert({
              itemId: forecast.itemId,
              itemName: forecast.itemName,
              notificationType,
              status: NotificationStatus.Unread,
              priority: forecast.priority,
              currentStock: forecast.currentStock,
              twoWeekDemand: forecast.twoWeekDemand,
              safetyBuffer: forecast.safetyBuffer,
              totalNeeded: forecast.totalNeeded,
              shortage: forecast.shortage,
              recommendedOrder: forecast.recommendedOrder,
              unit: forecast.unit,
              daysUntilStockout: forecast.daysUntilStockout,
              ordersAffected: forecast.ordersAffected,
              message,
            });

          newNotifications.push(notification);
          alertsCreated++;
        }
      } else if (
        existingNotification &&
        existingNotification.status !== NotificationStatus.Dismissed
      ) {
        await this.notificationCrud.updateOne({
          filter: { _id: existingNotification._id },
          update: {
            $set: {
              status: NotificationStatus.Dismissed,
              dismissedAt: new Date(),
            },
          },
        });

        alertsDismissed++;
      }
    }

    console.log(
      `Stock alert check complete: ${forecasts.length} items checked, ${alertsCreated} created, ${alertsDismissed} dismissed`,
    );

    return {
      checked: forecasts.length,
      alertsCreated,
      alertsDismissed,
      notifications: newNotifications,
    };
  }

  /**
   * Get all unread notifications
   * For displaying badge count on admin dashboard
   */
  async getUnreadNotifications() {
    return this.notificationCrud.findAllDataInCollection({
      filter: { status: NotificationStatus.Unread } as any,
      options: {
        lean: true,
        sort: { priority: -1, createdAt: -1 }, // Critical first, then newest
      },
    });
  }

  /**
   * Get all active notifications (unread + read, but not dismissed)
   * For main notifications panel
   */
  async getActiveNotifications() {
    return this.notificationCrud.findAllDataInCollection({
      filter: {
        status: { $in: [NotificationStatus.Unread, NotificationStatus.Read] },
      } as any,
      options: {
        lean: true,
        sort: { priority: -1, createdAt: -1 },
      },
    });
  }

  /**
   * Mark notification as read
   * Admin has viewed the notification
   */
  async markAsRead(notificationId: string) {
    const notification = await this.notificationCrud.findById({
      id: notificationId,
    });

    appAssert(notification, NOT_FOUND, "Notification not found");

    return this.notificationCrud.updateOne({
      filter: { _id: notificationId } as any,
      update: {
        $set: {
          status: NotificationStatus.Read,
          readAt: DateTime.now().setZone("Asia/Manila").toJSDate(),
        },
      } as any,
    });
  }

  /**
   * Dismiss notification
   * Admin has taken action (ordered stock)
   */
  async dismissNotification(notificationId: string) {
    const notification = await this.notificationCrud.findById({
      id: notificationId,
    });

    appAssert(notification, NOT_FOUND, "Notification not found");

    return this.notificationCrud.updateOne({
      filter: { _id: notificationId } as any,
      update: {
        $set: {
          status: NotificationStatus.Dismissed,
          dismissedAt: DateTime.now().setZone("Asia/Manila").toJSDate(),
        },
      } as any,
    });
  }

  /**
   * Dismiss all notifications for a specific item
   * Useful when admin manually restocks an item
   */
  async dismissAllForItem(itemId: string) {
    return this.notificationCrud.updateMany({
      filter: {
        "metadata.itemId": new mongoose.Types.ObjectId(itemId),
        category: NotificationCategory.Stock,
        status: { $ne: NotificationStatus.Dismissed },
      } as any,
      update: {
        $set: {
          status: NotificationStatus.Dismissed,
          dismissedAt: DateTime.now().setZone("Asia/Manila").toJSDate(),
        },
      } as any,
    });
  }
}
