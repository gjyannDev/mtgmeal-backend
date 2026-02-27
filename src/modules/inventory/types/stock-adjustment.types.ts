import mongoose, { Document, Model, Types } from "mongoose";
import { UnitEnum } from "./inventory.types";

export enum StockAdjustmentTypeEnum {
  StockIn = "stock_in",
  StockOut = "stock_out",
}

export interface IStockAdjustment {
  itemId: Types.ObjectId;
  type: StockAdjustmentTypeEnum;
  quantity: number;
  unit: UnitEnum;
  reason: string;
  notes?: string;
  previousStock: number;
  newStock: number;
}

export interface IStockAdjustmentMethods {}

export interface IStockAdjustmentDocument
  extends IStockAdjustment, Document, IStockAdjustmentMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStockAdjustmentModel extends Model<
  IStockAdjustmentDocument,
  {},
  IStockAdjustmentMethods
> {}
