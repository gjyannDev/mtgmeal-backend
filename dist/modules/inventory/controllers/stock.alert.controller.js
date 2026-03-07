"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const inventory_schema_1 = require("../../../modules/inventory/inventory.schema");
const stock_status_report_pdf_utils_1 = require("../../../modules/inventory/utils/stock-status-report-pdf.utils");
class StockAlertController {
    constructor(stockAlertService, twoWeekForecastService) {
        this.stockAlertService = stockAlertService;
        this.twoWeekForecastService = twoWeekForecastService;
        this.manualStockCheck = (0, catchError_utils_1.default)(async (req, res) => {
            logs_utils_1.logger.info("Manual stock check triggered by admin");
            const result = await this.stockAlertService.checkAndCreateStockAlerts();
            logs_utils_1.logger.info("Manual stock check complete checked=%d created=%d updated=%d", result.checked, result.alertsCreated);
            return response_utils_1.default.ok(res, result);
        });
        this.getAllForecasts = (0, catchError_utils_1.default)(async (req, res) => {
            const forecastDays = Number(req.query.forecastDays ?? 14);
            const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);
            const forecasts = await this.twoWeekForecastService.calculateAllItemsForecasts({
                forecastDays,
                safetyBufferPercent,
            });
            logs_utils_1.logger.info("Calculated forecasts for %d items", forecasts.length);
            return response_utils_1.default.ok(res, {
                count: forecasts.length,
                forecasts,
            });
        });
        this.getItemForecast = (0, catchError_utils_1.default)(async (req, res) => {
            const { itemId } = req.params;
            const forecastDays = Number(req.query.forecastDays ?? 14);
            const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);
            const forecast = await this.twoWeekForecastService.calculateItemForecast(itemId, {
                forecastDays,
                safetyBufferPercent,
            });
            logs_utils_1.logger.info("Calculated forecast for item=%s", itemId);
            return response_utils_1.default.ok(res, forecast);
        });
        this.getLowStockItems = (0, catchError_utils_1.default)(async (req, res) => {
            const forecastDays = Number(req.query.forecastDays ?? 14);
            const safetyBufferPercent = Number(req.query.safetyBufferPercent ?? 20);
            const items = await this.twoWeekForecastService.getItemsNeedingReorder({
                forecastDays,
                safetyBufferPercent,
            });
            logs_utils_1.logger.info("Found %d items needing reorder", items.length);
            return response_utils_1.default.ok(res, {
                count: items.length,
                items,
            });
        });
        this.getStockAlertSummaryController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = inventory_schema_1.StockAlertSummarySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.NOT_FOUND, "Result failed.");
            const { forecastDays, safetyBufferPercent, includeItems, pageSize, pageIndex, } = result.data;
            const summary = await this.twoWeekForecastService.getStockAlertSummary({
                forecastDays,
                safetyBufferPercent,
                includeItems,
                pageIndex,
                pageSize,
            });
            (0, appAssert_utils_1.default)(summary, httpStatusCode_1.BAD_REQUEST, "Failed to get stock alert summary");
            logs_utils_1.logger.info("Retrieved stock alert summary includeItems=%s page=%d", includeItems, pageSize);
            return response_utils_1.default.ok(res, summary);
        });
        this.downloadStockStatusReport = (0, catchError_utils_1.default)(async (req, res) => {
            const reportData = await this.twoWeekForecastService.generateStockStatusReportData();
            const pdfBuffer = await (0, stock_status_report_pdf_utils_1.generateStockStatusReportPdf)(reportData);
            const filename = `stock-status-report-${reportData.reportNumber}.pdf`;
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
            res.setHeader("Content-Length", pdfBuffer.length);
            logs_utils_1.logger.info("Stock status report generated ref=%s items=%d", reportData.reportNumber, reportData.summary.totalItems);
            return res.send(pdfBuffer);
        });
    }
}
exports.default = StockAlertController;
