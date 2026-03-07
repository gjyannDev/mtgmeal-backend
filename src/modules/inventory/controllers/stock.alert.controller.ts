import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import { logger } from "@/utils/logs.utils";
import StockAlertService from "@/modules/inventory/services/stock.alert.services";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import { StockAlertSummarySchema } from "@/modules/inventory/inventory.schema";
import { generateStockStatusReportPdf } from "@/modules/inventory/utils/stock-status-report-pdf.utils";
import type { Response } from "express";

export default class StockAlertController {
  constructor(
    private readonly stockAlertService: StockAlertService,
    private readonly twoWeekForecastService: TwoWeekForecastService,
  ) {}

  manualStockCheck = catchErrors(async (req, res) => {
    logger.info("Manual stock check triggered by admin");

    const result = await this.stockAlertService.checkAndCreateStockAlerts();

    logger.info(
      "Manual stock check complete checked=%d created=%d updated=%d",
      result.checked,
      result.alertsCreated,
    );

    return response.ok(res, result);
  });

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

  getItemForecast = catchErrors(async (req, res) => {
    const { itemId } = req.params as { itemId: string };
    const forecastDays = Number(req.query.forecastDays ?? 14);
    const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);

    const forecast = await this.twoWeekForecastService.calculateItemForecast(
      itemId,
      {
        forecastDays,
        safetyBufferPercent,
      },
    );

    logger.info("Calculated forecast for item=%s", itemId);

    return response.ok(res, forecast);
  });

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

  getStockAlertSummaryController = catchErrors(async (req, res) => {
    const result = StockAlertSummarySchema.safeParse(req.query);
    appAssert(result.success, NOT_FOUND, "Result failed.");

    const {
      forecastDays,
      safetyBufferPercent,
      includeItems,
      pageSize,
      pageIndex,
    } = result.data;

    const summary = await this.twoWeekForecastService.getStockAlertSummary({
      forecastDays,
      safetyBufferPercent,
      includeItems,
      pageIndex,
      pageSize,
    });
    appAssert(summary, BAD_REQUEST, "Failed to get stock alert summary");

    logger.info(
      "Retrieved stock alert summary includeItems=%s page=%d",
      includeItems,
      pageSize,
    );

    return response.ok(res, summary);
  });

  downloadStockStatusReport = catchErrors(async (req, res: Response) => {
    const reportData =
      await this.twoWeekForecastService.generateStockStatusReportData();

    const pdfBuffer = await generateStockStatusReportPdf(reportData);

    const filename = `stock-status-report-${reportData.reportNumber}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);

    logger.info(
      "Stock status report generated ref=%s items=%d",
      reportData.reportNumber,
      reportData.summary.totalItems,
    );

    return res.send(pdfBuffer);
  });
}
