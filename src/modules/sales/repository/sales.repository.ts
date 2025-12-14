import { ClientSession, FilterQuery, Model, UpdateQuery } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import SaleTransactions from "../models/sale-transactions.model";
import { ISaleTransactionDocument } from "../types/sales.types";

export class SalesRepository extends BaseRepository<ISaleTransactionDocument> {
  constructor(model: Model<ISaleTransactionDocument> = SaleTransactions) {
    super(model);
  }

  updateOrCreateTransaction = async (
    filter: FilterQuery<ISaleTransactionDocument>,
    update: UpdateQuery<ISaleTransactionDocument>,
    session: ClientSession
  ) => {
    return await this.findOrCreate(filter, update, session);
  };
}
