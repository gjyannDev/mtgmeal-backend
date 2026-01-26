import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import {  ClientSession, FilterQuery, Model, UpdateQuery } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import SaleTransactions from "../models/sale-transactions.model";
import { ISaleTransactionDocument } from "../types/sales.types";

export class SalesRepository extends BaseRepository<ISaleTransactionDocument> {
  constructor(model: Model<ISaleTransactionDocument> = SaleTransactions) {
    super(model);
  }

  //  Upsert / create transaction
  updateOrCreateTransaction = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<ISaleTransactionDocument>) => {
    return await this.findOrCreate({ filter, update, session });
  };

  //  Total revenue and transactions
  getTotalRevenue = async () => {
    const result = await this.model.aggregate([
      { $match: { status: "succeeded" } },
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

  //  Revenue by period (daily, weekly, monthly, yearly)
  getRevenueByPeriod = async (
    filterType: "daily" | "weekly" | "monthly" | "yearly",
    startDate?: Date,
    endDate?: Date
  ) => {
    const match: any = { status: "succeeded" };
    if (startDate && endDate) match.createdAt = { $gte: startDate, $lte: endDate };

    let dateFormat: string;
    switch (filterType) {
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

  //  Daily sales for a date range
  getDailySales = async (startDate?: Date, endDate?: Date) => {
    const match: any = { status: "succeeded" };
    if (startDate && endDate) {
      match.createdAt = { $gte: startDate, $lte: endDate };
    }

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

  //  Top meal plans
  getTopMealPlans = async (limit = 5) => {
    return this.model.aggregate([
      { $match: { status: "succeeded" } },
      {
        $group: {
          _id: "$mealPlanName",
          totalRevenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } }, // Most bought
      { $limit: limit },
    ]);
  };

  //  Most active customers
  getMostActiveCustomers = async (limit = 5) => {
    return this.model.aggregate([
      { $match: { status: "succeeded" } },
      {
        $group: {
          _id: "$customerEmail",
          totalSpent: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
        },
      },
      { $sort: { totalTransactions: -1 } }, // Most active by number of purchases
      { $limit: limit },
    ]);
  };
}
