import response from "@/utils/response.utils";
import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { DateTime } from "luxon";
import { parseEncodedQueryDateToISO } from "../../orders/utils/date.orders.utils";
import SalesService from "../services/sales.services";
import { AnalyticsFilterParams, PeriodFilter } from "../types/sales.types";

const VALID_PERIODS: PeriodFilter[] = [
  "this_week",
  "this_month",
  "this_year",
  "all_time",
  "custom",
];

const parsePeriodFilter = (value: unknown): PeriodFilter => {
  if (
    typeof value === "string" &&
    VALID_PERIODS.includes(value as PeriodFilter)
  ) {
    return value as PeriodFilter;
  }
  return "all_time";
};

// Helper to parse analytics filter params from query
const parseAnalyticsParams = (
  query: Record<string, any>,
): AnalyticsFilterParams => {
  const period = parsePeriodFilter(query.period);
  const startDate = query.startDate as string | undefined;
  const endDate = query.endDate as string | undefined;

  // If custom dates are provided, use them
  if (startDate && endDate) {
    return { period: "custom", startDate, endDate };
  }

  return { period };
};

export default class SalesController {
  constructor(private readonly salesService: SalesService) {}

  getSalesTransactionsController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const { transactionDate, paymentMethodUsed } = req.query;

    const query: Record<string, any> = {};

    if (transactionDate) {
      const parsedDate = parseEncodedQueryDateToISO(transactionDate as string);

      // transactionDate is stored as UTC ISO string; convert selected Manila day
      // to its UTC start/end range so filtering is by local calendar date.
      if (parsedDate) {
        const startUtc = DateTime.fromISO(parsedDate, {
          zone: "Asia/Manila",
        })
          .startOf("day")
          .toUTC()
          .toISO();

        const endUtc = DateTime.fromISO(parsedDate, {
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
      select:
        "transactionId invoiceNumber paymentId amount currency transactionDate createdAt customerEmail paymentMethodUsed status updatedAt mealPlanName customerName",
      lean: true,
    };

    const sales_transactions =
      await this.salesService.getTableSalesTransactionData({
        filter: query,
        pageIndex,
        pageSize,
        sort: { createdAt: -1 },
        options,
      });

    return response.ok(res, sales_transactions);
  });

  getAllAnalyticsController = catchErrors(async (req, res) => {
    const params = parseAnalyticsParams(req.query);
    const limit = Number(req.query.limit) || 5;

    const result = await this.salesService.getAllAnalytics(params, limit);

    return response.ok(res, result);
  });

  // Individual Analytics Controllers (also support period filter and custom date range)
  getTotalRevenueController = catchErrors(async (req, res) => {
    const params = parseAnalyticsParams(req.query);
    const result = await this.salesService.getTotalRevenue(params);
    return res.status(OK).json(result);
  });

  getRevenueByPeriodController = catchErrors(async (req, res) => {
    const groupBy =
      (req.query.groupBy as "daily" | "weekly" | "monthly" | "yearly") ??
      "daily";
    const params = parseAnalyticsParams(req.query);

    const result = await this.salesService.getRevenueByPeriod(groupBy, params);
    return res.status(OK).json(result);
  });

  getDailySalesController = catchErrors(async (req, res) => {
    const params = parseAnalyticsParams(req.query);
    const result = await this.salesService.getDailySales(params);
    return res.status(OK).json(result);
  });

  getTopMealPlansController = catchErrors(async (req, res) => {
    const limit = Number(req.query.limit) || 5;
    const params = parseAnalyticsParams(req.query);
    const result = await this.salesService.getTopMealPlans(limit, params);
    return res.status(OK).json(result);
  });

  getMostActiveCustomersController = catchErrors(async (req, res) => {
    const limit = Number(req.query.limit) || 5;
    const params = parseAnalyticsParams(req.query);
    const result = await this.salesService.getMostActiveCustomers(
      limit,
      params,
    );
    return res.status(OK).json(result);
  });
}
