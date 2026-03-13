"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const luxon_1 = require("luxon");
const date_orders_utils_1 = require("../../orders/utils/date.orders.utils");
const VALID_PERIODS = [
    "this_week",
    "this_month",
    "this_year",
    "all_time",
    "custom",
];
const parsePeriodFilter = (value) => {
    if (typeof value === "string" &&
        VALID_PERIODS.includes(value)) {
        return value;
    }
    return "all_time";
};
// Helper to parse analytics filter params from query
const parseAnalyticsParams = (query) => {
    const period = parsePeriodFilter(query.period);
    const startDate = query.startDate;
    const endDate = query.endDate;
    // If custom dates are provided, use them
    if (startDate && endDate) {
        return { period: "custom", startDate, endDate };
    }
    return { period };
};
class SalesController {
    constructor(salesService) {
        this.salesService = salesService;
        this.getSalesTransactionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const pageIndex = Number(req.query.pageIndex ?? 0);
            const pageSize = Number(req.query.pageSize ?? 10);
            const { transactionDate, paymentMethodUsed } = req.query;
            const query = {};
            if (transactionDate) {
                const parsedDate = (0, date_orders_utils_1.parseEncodedQueryDateToISO)(transactionDate);
                // transactionDate is stored as UTC ISO string; convert selected Manila day
                // to its UTC start/end range so filtering is by local calendar date.
                if (parsedDate) {
                    const startUtc = luxon_1.DateTime.fromISO(parsedDate, {
                        zone: "Asia/Manila",
                    })
                        .startOf("day")
                        .toUTC()
                        .toISO();
                    const endUtc = luxon_1.DateTime.fromISO(parsedDate, {
                        zone: "Asia/Manila",
                    })
                        .endOf("day")
                        .toUTC()
                        .toISO();
                    if (startUtc && endUtc) {
                        query.transactionDate = {
                            $gte: startUtc,
                            $lte: endUtc,
                        };
                    }
                }
            }
            if (paymentMethodUsed && typeof paymentMethodUsed === "string") {
                query.paymentMethodUsed = paymentMethodUsed;
            }
            const options = {
                select: "transactionId invoiceNumber paymentId amount currency transactionDate createdAt customerEmail paymentMethodUsed status updatedAt mealPlanName customerName",
                lean: true,
            };
            const sales_transactions = await this.salesService.getTableSalesTransactionData({
                filter: query,
                pageIndex,
                pageSize,
                sort: { createdAt: -1 },
                options,
            });
            return response_utils_1.default.ok(res, sales_transactions);
        });
        this.getAllAnalyticsController = (0, catchError_utils_1.default)(async (req, res) => {
            const params = parseAnalyticsParams(req.query);
            const limit = Number(req.query.limit) || 5;
            const result = await this.salesService.getAllAnalytics(params, limit);
            return response_utils_1.default.ok(res, result);
        });
        // Individual Analytics Controllers (also support period filter and custom date range)
        this.getTotalRevenueController = (0, catchError_utils_1.default)(async (req, res) => {
            const params = parseAnalyticsParams(req.query);
            const result = await this.salesService.getTotalRevenue(params);
            return res.status(httpStatusCode_1.OK).json(result);
        });
        this.getRevenueByPeriodController = (0, catchError_utils_1.default)(async (req, res) => {
            const groupBy = req.query.groupBy ??
                "daily";
            const params = parseAnalyticsParams(req.query);
            const result = await this.salesService.getRevenueByPeriod(groupBy, params);
            return res.status(httpStatusCode_1.OK).json(result);
        });
        this.getDailySalesController = (0, catchError_utils_1.default)(async (req, res) => {
            const params = parseAnalyticsParams(req.query);
            const result = await this.salesService.getDailySales(params);
            return res.status(httpStatusCode_1.OK).json(result);
        });
        this.getTopMealPlansController = (0, catchError_utils_1.default)(async (req, res) => {
            const limit = Number(req.query.limit) || 5;
            const params = parseAnalyticsParams(req.query);
            const result = await this.salesService.getTopMealPlans(limit, params);
            return res.status(httpStatusCode_1.OK).json(result);
        });
        this.getMostActiveCustomersController = (0, catchError_utils_1.default)(async (req, res) => {
            const limit = Number(req.query.limit) || 5;
            const params = parseAnalyticsParams(req.query);
            const result = await this.salesService.getMostActiveCustomers(limit, params);
            return res.status(httpStatusCode_1.OK).json(result);
        });
    }
}
exports.default = SalesController;
