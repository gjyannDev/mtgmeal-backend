import { DateTime } from "luxon";
import BaseService from "@/shared/BaseService";
import {
  IStockNotificationDocument,
  NotificationStatus,
  NotificationType,
  TwoWeekForecastParams,
} from "../types/inventory.types";
import { NOT_FOUND } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import StockNotificationRepository from "@/modules/inventory/repository/stock.notification.repository";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";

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
  private readonly notificationCrud: BaseService<IStockNotificationDocument>;

  constructor(
    private readonly stockNotificationRepository: StockNotificationRepository,
    private readonly twoWeekForecastService: TwoWeekForecastService
  ) {
    this.notificationCrud = new BaseService<IStockNotificationDocument>(
      stockNotificationRepository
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

    // Step 1: Get forecasts for all items
    const forecasts =
      await this.twoWeekForecastService.calculateAllItemsForecasts(params);

    let alertsCreated = 0;
    let alertsUpdated = 0;
    let alertsDismissed = 0;
    const newNotifications: IStockNotificationDocument[] = [];

    // Step 2: Process each item
    for (const forecast of forecasts) {
      const itemIdStr = String(forecast.itemId);

      // Check if there's already an active notification for this item
      const existingNotification =
        await this.stockNotificationRepository.findActiveNotificationForItem(
          itemIdStr
        );

      // Step 3a: If item needs reordering
      if (forecast.needsReorder) {
        // Generate human-readable message
        const message = this.generateAlertMessage(forecast);

        // Determine notification type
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
                notificationType,
                // Don't reset status - keep it as read if admin already viewed it
              },
            },
          });

          if (updated) alertsUpdated++;
        } else {
          // Create new notification
          const notification =
            await this.stockNotificationRepository.createNotification({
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
              readAt: null,
              dismissedAt: null,
            });

          newNotifications.push(notification);
          alertsCreated++;
        }
      }
      // Step 3b: If item has sufficient stock
      else if (
        existingNotification &&
        existingNotification.status !== NotificationStatus.Dismissed
      ) {
        // Auto-dismiss notification since stock is now sufficient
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
   * Generate human-readable alert message
   * Makes the notification actionable and clear
   */
  private generateAlertMessage(forecast: any): string {
    const {
      itemName,
      currentStock,
      twoWeekDemand,
      totalNeeded,
      shortage,
      recommendedOrder,
      unit,
      daysUntilStockout,
      ordersAffected,
      priority,
    } = forecast;

    if (priority === "critical") {
      return (
        `🔴 CRITICAL: ${itemName} has only ${currentStock} ${unit} remaining (${daysUntilStockout} days left). ` +
        `${ordersAffected} upcoming orders need this item. Order ${recommendedOrder} ${unit} immediately!`
      );
    } else if (priority === "high") {
      return (
        `🟠 ${itemName} stock (${currentStock} ${unit}) will not cover the next 2 weeks. ` +
        `Need: ${totalNeeded} ${unit} for ${ordersAffected} orders. ` +
        `Shortage: ${Math.abs(
          shortage
        )} ${unit}. Recommend ordering ${recommendedOrder} ${unit}.`
      );
    } else if (priority === "medium") {
      return (
        `🟡 ${itemName} stock is running low. Current: ${currentStock} ${unit}, ` +
        `needed for 2 weeks: ${twoWeekDemand} ${unit}. ` +
        `Consider ordering ${recommendedOrder} ${unit} to maintain safety buffer.`
      );
    } else {
      return `✅ ${itemName} stock is sufficient (${currentStock} ${unit}) for the next 2 weeks.`;
    }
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
