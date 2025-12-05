import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { getAllSalesTransactions } from "../repository/sales.repository";

export const getSalesTransactionsController = catchErrors(async (req, res) => {
  const sales_transactions = await getAllSalesTransactions();

  return res.status(OK).json(sales_transactions);
});
