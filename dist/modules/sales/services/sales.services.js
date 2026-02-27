"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const sales_repository_1 = require("../repository/sales.repository");
class SalesService {
    constructor(salesRepository = new sales_repository_1.SalesRepository()) {
        this.salesRepository = salesRepository;
        this.userBaseService = new BaseService_1.default(new sales_repository_1.SalesRepository());
        this.SaveSaleTransactionService = async ({ checkoutData, paymentEventId, session, paymentId, }) => {
            const intent = checkoutData.payment_intent;
            const paymentIntentId = intent.id;
            const filter = { paymentIntentId: paymentIntentId };
            const update = {
                $set: {
                    userId: checkoutData.metadata.userId,
                    status: intent.attributes.status,
                    amount: intent.attributes.amount,
                    currency: intent.attributes.currency,
                    customerEmail: checkoutData.billing?.email ?? null,
                    customerName: checkoutData.billing?.name ?? null,
                    paymentMethodTypes: checkoutData.payment_method_types ?? [],
                    paymentMethodUsed: checkoutData.payment_method_used ?? null,
                    mealPlanName: checkoutData.metadata.mealPlanName,
                    addressId: checkoutData.metadata.addressId,
                    metadata: {
                        unitPrice: checkoutData.metadata.unitPrice,
                        mealsPerDay: checkoutData.metadata.mealsPerDay,
                        calories: checkoutData.metadata.calories,
                        quantity: checkoutData.metadata.quantity,
                        days: checkoutData.metadata.days,
                        deliveryWindow: checkoutData.metadata.deliveryWindow,
                        deliveryType: checkoutData.metadata.deliveryType,
                        label: checkoutData.metadata.label,
                        startDate: checkoutData.metadata.startDate,
                        coordinates: checkoutData.metadata.coordinates
                            ? {
                                latitude: checkoutData.metadata.coordinates.latitude,
                                longitude: checkoutData.metadata.coordinates.longitude,
                            }
                            : null,
                        address: {
                            city: checkoutData.billing?.address.city,
                            country: checkoutData.billing?.address.country,
                            line1: checkoutData.billing?.address.line1,
                            line2: checkoutData.billing?.address.line2,
                            postal_code: checkoutData.billing?.address.postal_code,
                            state: checkoutData.billing?.address.state,
                        },
                    },
                },
                $setOnInsert: {
                    paymentIntentId: paymentIntentId,
                    paymentEventId: paymentEventId,
                    paymentId: paymentId,
                    transactionDate: new Date().toISOString().split("T")[0],
                },
            };
            const doc = await this.salesRepository.findOrCreate({
                filter,
                update,
                session,
            });
            const created = doc
                ? doc.createdAt.getTime() === doc.updatedAt.getTime()
                : false;
            return { transaction: doc, created };
        };
        this.getTableSalesTransactionData = async ({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) => {
            return this.userBaseService.findPaginatedData({
                filter,
                pageIndex,
                pageSize,
                sort,
                options,
            });
        };
        this.getDateRangeFromPeriod = (period) => {
            return this.salesRepository.getDateRangeFromPeriod(period);
        };
        this.getTotalRevenue = async (params) => {
            const [result, refunds] = await Promise.all([
                this.salesRepository.getTotalRevenue(params),
                this.salesRepository.getTotalRefunds(params),
            ]);
            const averageOrderValue = result.totalTransactions > 0
                ? result.totalRevenue / result.totalTransactions
                : 0;
            const netRevenue = Math.max(0, result.totalRevenue - refunds.totalRefunds);
            return {
                ...result,
                averageOrderValue: Math.round(averageOrderValue * 100) / 100,
                totalRefunds: refunds.totalRefunds,
                totalRefundCount: refunds.totalRefundCount,
                netRevenue,
            };
        };
        this.getRevenueByPeriod = async (groupBy, params) => {
            return this.salesRepository.getRevenueByPeriod(groupBy, params);
        };
        this.getDailySales = async (params) => {
            return this.salesRepository.getDailySales(params);
        };
        this.getTopMealPlans = async (limit = 5, params) => {
            return this.salesRepository.getTopMealPlans(limit, params);
        };
        this.getMostActiveCustomers = async (limit = 5, params) => {
            return this.salesRepository.getMostActiveCustomers(limit, params);
        };
        this.getAllAnalytics = async (params = {}, limit = 5) => {
            const { period = "all_time", startDate, endDate } = params;
            // Calculate date range to return to frontend
            let dateRange = null;
            if (startDate && endDate) {
                // Custom date range provided
                dateRange = {
                    startDate: startDate instanceof Date
                        ? startDate.toISOString().split("T")[0]
                        : startDate,
                    endDate: endDate instanceof Date
                        ? endDate.toISOString().split("T")[0]
                        : endDate,
                };
            }
            else if (period !== "all_time") {
                // Calculate from period
                const range = this.getDateRangeFromPeriod(period);
                if (range) {
                    dateRange = {
                        startDate: range.startDate.toISOString().split("T")[0],
                        endDate: range.endDate.toISOString().split("T")[0],
                    };
                }
            }
            const filterParams = startDate && endDate ? { startDate, endDate } : { period };
            const [totalRevenue, dailySales, topMealPlans, mostActiveCustomers] = await Promise.all([
                this.getTotalRevenue(filterParams),
                this.getDailySales(filterParams),
                this.getTopMealPlans(limit, filterParams),
                this.getMostActiveCustomers(limit, filterParams),
            ]);
            return {
                period,
                dateRange,
                totalRevenue,
                dailySales,
                topMealPlans,
                mostActiveCustomers,
            };
        };
    }
}
exports.default = SalesService;
