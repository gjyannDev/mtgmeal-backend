import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import { logger } from "@/utils/logs.utils";
import StockAlertService from "@/modules/inventory/services/stock.alert.services";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import { PaginatedNotificationQuerySchema } from "@/modules/inventory/inventory.schema";
import appAssert from "@/utils/appAssert.utils";
import { NOT_FOUND } from "@/constants/httpStatusCode";

/**
 * Stock Alert Controller
 *
 * Purpose: Handle HTTP requests for stock alerts and forecasts
 *
 * Endpoints:
 * - GET /notifications - List notifications with filters
 * - GET /notifications/unread - Get unread count
 * - GET /notifications/active - Get active notifications
 * - PATCH /notifications/:id/read - Mark as read
 * - PATCH /notifications/:id/dismiss - Dismiss notification
 * - POST /notifications/check - Manually trigger stock check
 * - GET /forecast - Get forecast for all items
 * - GET /forecast/:itemId - Get forecast for specific item
 * - GET /low-stock - Get items needing reorder
 */
export default class StockAlertController {
  constructor(
    private readonly stockAlertService: StockAlertService,
    private readonly twoWeekForecastService: TwoWeekForecastService
  ) {}

  /**
   * GET /api/inventory/notifications
   * Get paginated notifications with optional filters
   */
  getPaginatedNotifications = catchErrors(async (req, res) => {
    const result = PaginatedNotificationQuerySchema.safeParse(req.query);

    appAssert(result.success, NOT_FOUND, "Result failed.");

    const { pageIndex, pageSize, filter, sort } = result.data;
    const { category, status, priority } = filter ?? {};

    const { notifications } =
      await this.stockAlertService.getPaginatedNotifications({
        status,
        priority,
        category,
        pageIndex,
        pageSize,
      });
    logger.info(
      "Fetched notifications page=%d size=%d total=%d",
      pageIndex,
      pageSize
    );

    return response.ok(res, notifications);
  });

  /**
   * GET /api/inventory/notifications/unread
   * Get all unread notifications (for badge count)
   */
  getUnreadNotifications = catchErrors(async (req, res) => {
    const notifications = await this.stockAlertService.getUnreadNotifications();

    logger.info("Fetched unread notifications count=%d", notifications.length);

    return response.ok(res, {
      count: notifications.length,
      notifications,
    });
  });

  /**
   * GET /api/inventory/notifications/active
   * Get all active notifications (unread + read, not dismissed)
   */
  getActiveNotifications = catchErrors(async (req, res) => {
    const notifications = await this.stockAlertService.getActiveNotifications();

    logger.info("Fetched active notifications count=%d", notifications.length);

    return response.ok(res, {
      count: notifications.length,
      notifications,
    });
  });

  /**
   * PATCH /api/inventory/notifications/:id/read
   * Mark notification as read
   */
  markAsRead = catchErrors(async (req, res) => {
    const { id } = req.params;

    const updated = await this.stockAlertService.markAsRead(id);

    logger.info("Notification marked as read id=%s", id);

    return response.ok(res, { success: true, notification: updated });
  });

  /**
   * PATCH /api/inventory/notifications/:id/dismiss
   * Dismiss notification (admin took action)
   */
  dismissNotification = catchErrors(async (req, res) => {
    const { id } = req.params;

    const updated = await this.stockAlertService.dismissNotification(id);

    logger.info("Notification dismissed id=%s", id);

    return response.ok(res, { success: true, notification: updated });
  });

  /**
   * POST /api/inventory/notifications/dismiss-item/:itemId
   * Dismiss all notifications for a specific item
   */
  dismissAllForItem = catchErrors(async (req, res) => {
    const { itemId } = req.params;

    const result = await this.stockAlertService.dismissAllForItem(itemId);

    logger.info("Dismissed all notifications for item=%s", itemId);

    return response.ok(res, { success: true, result });
  });

  /**
   * POST /api/inventory/notifications/check
   * Manually trigger stock alert check (admin can force check)
   */
  manualStockCheck = catchErrors(async (req, res) => {
    logger.info("Manual stock check triggered by admin");

    const result = await this.stockAlertService.checkAndCreateStockAlerts();

    logger.info(
      "Manual stock check complete checked=%d created=%d updated=%d",
      result.checked,
      result.alertsCreated,
      result.alertsUpdated
    );

    return response.ok(res, result);
  });

  /**
   * GET /api/inventory/forecast
   * Get two-week forecast for all items
   */
  getAllForecasts = catchErrors(async (req, res) => {
    const forecastDays = Number(req.query.forecastDays ?? 14);
    const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);

    const forecasts =
      await this.twoWeekForecastService.calculateAllItemsForecasts({
        forecastDays,
        safetyBufferPercent,
      });

    logger.info("Calculated forecasts for %d items", forecasts.length);

    return response.ok(res, {
      count: forecasts.length,
      forecasts,
    });
  });

  /**
   * GET /api/inventory/forecast/:itemId
   * Get two-week forecast for specific item
   */
  getItemForecast = catchErrors(async (req, res) => {
    const { itemId } = req.params;
    const forecastDays = Number(req.query.forecastDays ?? 14);
    const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);

    const forecast = await this.twoWeekForecastService.calculateItemForecast(
      itemId,
      {
        forecastDays,
        safetyBufferPercent,
      }
    );

    logger.info("Calculated forecast for item=%s", itemId);

    return response.ok(res, forecast);
  });

  /**
   * GET /api/inventory/low-stock
   * Get only items that need reordering (filtered view)
   */
  getLowStockItems = catchErrors(async (req, res) => {
    const forecastDays = Number(req.query.forecastDays ?? 14);
    const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);

    const items = await this.twoWeekForecastService.getItemsNeedingReorder({
      forecastDays,
      safetyBufferPercent,
    });

    logger.info("Found %d items needing reorder", items.length);

    return response.ok(res, {
      count: items.length,
      items,
    });
  });
}
