import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { parseEncodedQueryDateToISO } from "../../orders/utils/date.orders.utils";
import SalesService from "../services/sales.services";

export default class SalesController {
  constructor(private readonly salesService: SalesService) {}

  getSalesTransactionsController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const { transactionDate, paymentMethodUsed } = req.query;

    const query: Record<string, any> = {};

    if (transactionDate) {
      query.transactionDate = parseEncodedQueryDateToISO(
        transactionDate as string
      );
    }

    if (paymentMethodUsed && typeof paymentMethodUsed === "string") {
      query.paymentMethodUsed = paymentMethodUsed;
    }

    const options = {
      select:
        "amount currency transactionDate customerEmail paymentMethodUsed status updatedAt mealPlanName customerName",
      lean: true,
    };

    const sales_transactions =
      await this.salesService.getTableSalesTransactionData({
        filter: query,
        pageIndex,
        pageSize,
        sort: { createdAt: 1 },
        options,
      });

    return res.status(OK).json(sales_transactions);
  });
}
