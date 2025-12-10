import { ClientSession } from "mongoose";
import SaleTransactions from "../models/sale-transactions.model";

export class SaleTransactionsRepository {
  static async upsertTransaction(
    filter: any,
    update: any,
    session: ClientSession
  ) {
    return await SaleTransactions.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    }).exec();
  }

  static async findByPaymentIntent(paymentIntentId: string) {
    return await SaleTransactions.findOne({ paymentIntentId }).exec();
  }

  static async getAllSalesTransactions(
    query: any,
    pageIndex: number,
    pageSize: number
  ) {
    const [transactions, totalCount] = await Promise.all([
      SaleTransactions.find(query)
        .select(
          "amount currency transactionDate customerEmail paymentMethodUsed status updatedAt mealPlanName customerName"
        )
        .skip(pageIndex * pageSize)
        .limit(pageSize)
        .sort({ createdAt: 1 })
        .lean(),
      SaleTransactions.countDocuments(query),
    ]);

    return { rows: transactions, totalCount };
  }
}
