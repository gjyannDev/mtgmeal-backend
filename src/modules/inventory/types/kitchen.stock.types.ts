import { UnitEnum } from "@/modules/inventory/types/inventory.types";
import mongoose, { Document, Model } from "mongoose";

// Inventory Deduct Run
export enum DeductionRunStatus {
  Processing = "processing",
  Completed = "completed",
  Failed = "failed",
}

export interface IInventoryDeductionRun {
  kitchenDate: string; // YYYY-MM-DD
  status: DeductionRunStatus;
  attemptCount: number;
  processedAt?: Date | null;
  lastError?: string | null;
  meta?: {
    ordersMatched?: number;
    ingredientLines?: number;
  };
}

export interface IInventoryDeductionRunMethods {}

export interface IInventoryDeductionRunDocument
  extends IInventoryDeductionRun,
    Document,
    IInventoryDeductionRunMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInventoryDeductionRunModel
  extends Model<
    IInventoryDeductionRunDocument,
    {},
    IInventoryDeductionRunMethods
  > {}

export type AggregatedIngredient = {
  ingredientId: mongoose.Types.ObjectId;
  ingredientName: string;
  requiredQuantity: number; // in item.unit
  unit: UnitEnum; // item.unit
};

export type AggregatedReturnedPromiseData = {
  _id: { ingredientId: any; unit: string };
  ingredientName: string;
  totalQty: number;
};
