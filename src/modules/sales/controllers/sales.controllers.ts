import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { parseEncodedQueryDateToISO } from "../../orders/utils/date.orders.utils";
import { SaleTransactionsRepository } from "../repository/sales.repository";

export const getSalesTransactionsController = catchErrors(async (req, res) => {
  const pageIndex = Number(req.query.pageIndex ?? 0);
  const pageSize = Number(req.query.pageSize ?? 10);

  const { transactionDate, paymentMethodUsed } = req.query;

  const query: Record<string, any> = {};

  if (transactionDate) {
    query.transactionDate = parseEncodedQueryDateToISO(transactionDate as string);
  }

  if (paymentMethodUsed && typeof paymentMethodUsed === "string") {
    query.paymentMethodUsed = paymentMethodUsed;
  }

  const sales_transactions =
    await SaleTransactionsRepository.getAllSalesTransactions(
      query,
      pageIndex,
      pageSize
    );

  return res.status(OK).json(sales_transactions);
});
