import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import StockAdjustmentModel from "../models/stock-adjustment.model";
import { IStockAdjustmentDocument } from "../types/stock-adjustment.types";

export default class StockAdjustmentRepository extends BaseRepository<IStockAdjustmentDocument> {
  constructor(model: Model<IStockAdjustmentDocument> = StockAdjustmentModel) {
    super(model);
  }
}
