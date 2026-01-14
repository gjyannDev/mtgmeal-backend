import { DateTime } from "luxon";
import BaseService from "@/shared/BaseService";
import { TwoWeekForecastParams } from "../types/inventory.types";
import { NOT_FOUND } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import StockNotificationHandler from "@/modules/notifications/services/handlers/stock.notification.handler";
import {
  INotificationDocument,
  NotificationRecipientType,
  NotificationStatus,
  NotificationType,
} from "@/modules/notifications/types/notification.types";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { generateAlertMessage } from "@/modules/inventory/utils/inventory.utils";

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
    private readonly stockNotificationHandler: StockNotificationHandler
  ) {
    this.notificationCrud = new BaseService<INotificationDocument>(
      notificationRepository
    );
  }

  /**
   * Main alert check method
   * Called by scheduled job to check all items and create/update notifications
   *
   * Logic:
   * - Calculate forecast for all items
   * - Items needing reorder → Create/update notification
   * - Items with sufficient stock → Dismiss existing notifications
   *
   * @param params - Optional forecast parameters
   * @returns Summary of check results
   */
  async checkAndCreateStockAlerts(params: TwoWeekForecastParams = {}) {
    console.log("Starting stock alert check...");

    const forecasts =
      await this.twoWeekForecastService.calculateAllItemsForecasts(params);

    let alertsCreated = 0;
    let alertsUpdated = 0;
    let alertsDismissed = 0;
    const newNotifications: INotificationDocument[] = [];

    for (const forecast of forecasts) {
      const itemIdStr = String(forecast.itemId);

      const existingNotification =
        await this.notificationRepository.findActiveNotificationForItem(
          itemIdStr
        );

      if (forecast.needsReorder) {
        const message = generateAlertMessage(forecast);

        const notificationType =
          forecast.priority === "critical"
            ? NotificationType.Critical
            : NotificationType.TwoWeekForecast;

        if (existingNotification) {
          // Update existing notification with latest data
          const updated = await this.notificationCrud.updateOne({
            filter: { _id: existingNotification._id },
            update: {
              $set: {
                currentStock: forecast.currentStock,
                twoWeekDemand: forecast.twoWeekDemand,
                safetyBuffer: forecast.safetyBuffer,
                totalNeeded: forecast.totalNeeded,
                shortage: forecast.shortage,
                recommendedOrder: forecast.recommendedOrder,
                priority: forecast.priority,
                daysUntilStockout: forecast.daysUntilStockout,
                ordersAffected: forecast.ordersAffected,
                message,
                type: notificationType,
              },
            },
          });

          if (updated) alertsUpdated++;
        } else {
          // Create new notification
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
      `Stock alert check complete: ${forecasts.length} items checked, ${alertsCreated} created, ${alertsUpdated} updated, ${alertsDismissed} dismissed`
    );

    return {
      checked: forecasts.length,
      alertsCreated,
      alertsUpdated,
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
      } as any,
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
      } as any,
    });
  }

  /**
   * Get paginated notifications with filtering
   * For full notifications history page
   */
  async getPaginatedNotifications(options: {
    pageIndex?: number;
    pageSize?: number;
    status?: NotificationStatus;
    priority?: string;
  }) {
    const { pageIndex = 0, pageSize = 20, status, priority } = options;

    const filter: any = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const skip = pageIndex * pageSize;

    const [notifications, total] = await Promise.all([
      this.notificationCrud.findAllDataInCollection({
        filter,
        options: {
          lean: true,
          sort: { priority: -1, createdAt: -1 },
          skip,
          limit: pageSize,
        } as any,
      }),
      this.notificationCrud.countDoc({ filter }),
    ]);

    return {
      data: notifications,
      pagination: {
        pageIndex,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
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
        itemId,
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
