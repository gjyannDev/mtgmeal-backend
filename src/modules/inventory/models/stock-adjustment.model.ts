import mongoose from "mongoose";
import { UnitEnum } from "../types/inventory.types";
import {
  IStockAdjustmentDocument,
  IStockAdjustmentModel,
  StockAdjustmentTypeEnum,
} from "../types/stock-adjustment.types";

const stockAdjustmentSchema = new mongoose.Schema<
  IStockAdjustmentDocument,
  IStockAdjustmentModel
>(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(StockAdjustmentTypeEnum),
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      enum: Object.values(UnitEnum),
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

stockAdjustmentSchema.index({ itemId: 1, createdAt: -1 });

const StockAdjustmentModel = mongoose.model<
  IStockAdjustmentDocument,
  IStockAdjustmentModel
>("StockAdjustment", stockAdjustmentSchema);

export default StockAdjustmentModel;
