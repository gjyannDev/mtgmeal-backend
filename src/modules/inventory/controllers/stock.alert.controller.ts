import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import { logger } from "@/utils/logs.utils";
import StockAlertService from "@/modules/inventory/services/stock.alert.services";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";

export default class StockAlertController {
  constructor(
    private readonly stockAlertService: StockAlertService,
    private readonly twoWeekForecastService: TwoWeekForecastService
  ) {}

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
