import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { SaleTransactionsRepository } from "../repository/sales.repository";

export const getSalesTransactionsController = catchErrors(async (req, res) => {
  const sales_transactions =
    await SaleTransactionsRepository.getAllSalesTransactions();

  return res.status(OK).json(sales_transactions);
});
