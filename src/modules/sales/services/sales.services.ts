import mongoose from "mongoose";
import BaseService from "../../../shared/BaseService";
import { FindPaginatedDataParams } from "../../../shared/types/db-types";
import { SalesRepository } from "../repository/sales.repository";
import {
  AnalyticsFilterParams,
  ISaleTransactionDocument,
  PeriodFilter,
  SaleTransactionsResponse,
  SaveSaleTransaction,
} from "../types/sales.types";

export default class SalesService {
  private readonly userBaseService = new BaseService<ISaleTransactionDocument>(
    new SalesRepository(),
  );

  constructor(private readonly salesRepository = new SalesRepository()) {}

  SaveSaleTransactionService = async ({
    checkoutData,
    paymentEventId,
    session,
    paymentId,
  }: SaveSaleTransaction): Promise<SaleTransactionsResponse> => {
    const intent = checkoutData.payment_intent;
    const paymentIntentId = intent.id;

    const filter = { paymentIntentId: paymentIntentId };

    // Pre-generate IDs so they are ready for both insert and update-fallback paths.
    const newTransactionId = generateTransactionId();
    const newInvoiceNumber = generateInvoiceNumber();
    const newTransactionDate = new Date().toISOString();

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
          customerNotes: checkoutData.metadata.customerNotes,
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
        transactionDate: newTransactionDate,
        transactionId: newTransactionId,
        invoiceNumber: newInvoiceNumber,
      },
    };

    let doc = await this.salesRepository.findOrCreate({
      filter,
      update,
      session,
    });

    // If the upsert matched an existing document (update path), $setOnInsert
    // does not fire — transactionId and invoiceNumber will be missing.
    // Patch them now using the pre-generated values so they are always present.
    if (doc && (!doc.transactionId || !doc.invoiceNumber)) {
      doc = await this.salesRepository.findOrCreate({
        filter,
        update: {
          $set: {
            ...(doc.transactionId ? {} : { transactionId: newTransactionId }),
            ...(doc.invoiceNumber ? {} : { invoiceNumber: newInvoiceNumber }),
            ...(doc.transactionDate
              ? {}
              : { transactionDate: newTransactionDate }),
          },
        },
        session,
      });
    }

    const created = doc
      ? doc.createdAt.getTime() === doc.updatedAt.getTime()
      : false;

    return { transaction: doc, created };
  };

  getTableSalesTransactionData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<ISaleTransactionDocument>) => {
    return this.userBaseService.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  };

  getDateRangeFromPeriod = (period: PeriodFilter) => {
    return this.salesRepository.getDateRangeFromPeriod(period);
  };

  getTotalRevenue = async (params?: AnalyticsFilterParams) => {
    const [result, refunds] = await Promise.all([
      this.salesRepository.getTotalRevenue(params),
      this.salesRepository.getTotalRefunds(params),
    ]);

    const averageOrderValue =
      result.totalTransactions > 0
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

  getRevenueByPeriod = async (
    groupBy: "daily" | "weekly" | "monthly" | "yearly",
    params?: AnalyticsFilterParams,
  ) => {
    return this.salesRepository.getRevenueByPeriod(groupBy, params);
  };

  getDailySales = async (params?: AnalyticsFilterParams) => {
    return this.salesRepository.getDailySales(params);
  };

  getTopMealPlans = async (limit = 5, params?: AnalyticsFilterParams) => {
    return this.salesRepository.getTopMealPlans(limit, params);
  };

  getMostActiveCustomers = async (
    limit = 5,
    params?: AnalyticsFilterParams,
  ) => {
    return this.salesRepository.getMostActiveCustomers(limit, params);
  };

  getAllAnalytics = async (params: AnalyticsFilterParams = {}, limit = 5) => {
    const { period = "all_time", startDate, endDate } = params;

    // Calculate date range to return to frontend
    let dateRange: { startDate: string; endDate: string } | null = null;

    if (startDate && endDate) {
      // Custom date range provided
      dateRange = {
        startDate:
          startDate instanceof Date
            ? startDate.toISOString().split("T")[0]
            : startDate,
        endDate:
          endDate instanceof Date
            ? endDate.toISOString().split("T")[0]
            : endDate,
      };
    } else if (period !== "all_time") {
      // Calculate from period
      const range = this.getDateRangeFromPeriod(period);
      if (range) {
        dateRange = {
          startDate: range.startDate.toISOString().split("T")[0],
          endDate: range.endDate.toISOString().split("T")[0],
        };
      }
    }

    const filterParams: AnalyticsFilterParams =
      startDate && endDate ? { startDate, endDate } : { period };

    const [totalRevenue, dailySales, topMealPlans, mostActiveCustomers] =
      await Promise.all([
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

function generateTransactionId(): string {
  const now = new Date();
  const dateStr = now.toISOString().split("T")[0].replace(/-/g, "");
  const uniquePart = new mongoose.Types.ObjectId()
    .toString()
    .slice(-6)
    .toUpperCase();
  return `TXN-${dateStr}-${uniquePart}`;
}

function generateInvoiceNumber(): string {
  const now = new Date();
  const dateStr = now.toISOString().split("T")[0].replace(/-/g, "");
  const uniquePart = new mongoose.Types.ObjectId()
    .toString()
    .slice(-6)
    .toUpperCase();
  return `INV-${dateStr}-${uniquePart}`;
}
