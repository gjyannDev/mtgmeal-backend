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

  static async getAllSalesTransactions() {
    return await SaleTransactions.find({})
      .select(
        "amount currency createdAt customerEmail paymentMethodUsed status updatedAt mealPlanName customerName"
      )
      .lean();
  }
}
