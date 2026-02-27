"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesRepository = void 0;
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const sale_transactions_model_1 = __importDefault(require("../models/sale-transactions.model"));
const cancellation_request_model_1 = __importDefault(require("../../orders/models/cancellation-request.model"));
const cancellation_request_types_1 = require("../../orders/types/cancellation-request.types");
class SalesRepository extends BaseRepository_1.default {
    constructor(model = sale_transactions_model_1.default) {
        super(model);
        this.getDateRangeFromPeriod = (period) => {
            const now = new Date();
            let startDate;
            let endDate;
            switch (period) {
                case "this_week": {
                    // Monday as start of week
                    startDate = new Date(now);
                    const dayOfWeek = startDate.getDay();
                    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
                    startDate.setDate(startDate.getDate() - diff);
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date(startDate);
                    endDate.setDate(startDate.getDate() + 6); // Sunday
                    endDate.setHours(23, 59, 59, 999);
                    break;
                }
                case "this_month": {
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    startDate.setHours(0, 0, 0, 0);
                    // Last day of current month
                    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                    endDate.setHours(23, 59, 59, 999);
                    break;
                }
                case "this_year": {
                    startDate = new Date(now.getFullYear(), 0, 1);
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date(now.getFullYear(), 11, 31);
                    endDate.setHours(23, 59, 59, 999);
                    break;
                }
                case "all_time":
                default:
                    return null;
            }
            return { startDate, endDate };
        };
        this.buildMatchQuery = (params) => {
            const match = { status: "succeeded" };
            if (params?.startDate && params?.endDate) {
                const startDate = new Date(params.startDate);
                startDate.setHours(0, 0, 0, 0);
                const endDate = new Date(params.endDate);
                endDate.setHours(23, 59, 59, 999);
                match.createdAt = { $gte: startDate, $lte: endDate };
            }
            else if (params?.period && params.period !== "all_time") {
                const dateRange = this.getDateRangeFromPeriod(params.period);
                if (dateRange) {
                    match.createdAt = {
                        $gte: dateRange.startDate,
                        $lte: dateRange.endDate,
                    };
                }
            }
            return match;
        };
        this.getTotalRevenue = async (params) => {
            const match = this.buildMatchQuery(params);
            const result = await this.model.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: null,
                        totalRevenue: { $sum: "$amount" },
                        totalTransactions: { $sum: 1 },
                    },
                },
            ]);
            return result[0] ?? { totalRevenue: 0, totalTransactions: 0 };
        };
        this.getRevenueByPeriod = async (groupBy, params) => {
            const match = this.buildMatchQuery(params);
            let dateFormat;
            switch (groupBy) {
                case "daily":
                    dateFormat = "%Y-%m-%d";
                    break;
                case "weekly":
                    dateFormat = "%Y-%U";
                    break;
                case "monthly":
                    dateFormat = "%Y-%m";
                    break;
                case "yearly":
                    dateFormat = "%Y";
                    break;
                default:
                    dateFormat = "%Y-%m-%d";
            }
            return this.model.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
                        totalRevenue: { $sum: "$amount" },
                        totalTransactions: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]);
        };
        this.getDailySales = async (params) => {
            const match = this.buildMatchQuery(params);
            return this.model.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                        totalAmount: { $sum: "$amount" },
                        totalTransactions: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]);
        };
        this.getTopMealPlans = async (limit = 5, params) => {
            const match = this.buildMatchQuery(params);
            return this.model.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: "$mealPlanName",
                        totalRevenue: { $sum: "$amount" },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { count: -1 } },
                { $limit: limit },
            ]);
        };
        this.getMostActiveCustomers = async (limit = 5, params) => {
            const match = this.buildMatchQuery(params);
            return this.model.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: "$customerEmail",
                        totalSpent: { $sum: "$amount" },
                        totalTransactions: { $sum: 1 },
                    },
                },
                { $sort: { totalTransactions: -1 } },
                { $limit: limit },
            ]);
        };
        /**
         * Aggregate approved cancellation refunds within the same date window.
         * Uses `processedAt` so only actually-processed refunds are counted.
         */
        this.getTotalRefunds = async (params) => {
            const refundMatch = {
                status: cancellation_request_types_1.CancellationRequestStatus.Approved,
                refundAmount: { $gt: 0 },
            };
            if (params?.startDate && params?.endDate) {
                const startDate = new Date(params.startDate);
                startDate.setHours(0, 0, 0, 0);
                const endDate = new Date(params.endDate);
                endDate.setHours(23, 59, 59, 999);
                refundMatch.processedAt = { $gte: startDate, $lte: endDate };
            }
            else if (params?.period && params.period !== "all_time") {
                const dateRange = this.getDateRangeFromPeriod(params.period);
                if (dateRange) {
                    refundMatch.processedAt = {
                        $gte: dateRange.startDate,
                        $lte: dateRange.endDate,
                    };
                }
            }
            const result = await cancellation_request_model_1.default.aggregate([
                { $match: refundMatch },
                {
                    $group: {
                        _id: null,
                        totalRefunds: { $sum: "$refundAmount" },
                        totalRefundCount: { $sum: 1 },
                    },
                },
            ]);
            return result[0] ?? { totalRefunds: 0, totalRefundCount: 0 };
        };
    }
}
exports.SalesRepository = SalesRepository;
