import {
  DeductionRunStatus,
  IInventoryDeductionRunDocument,
  IInventoryDeductionRunModel,
} from "@/modules/inventory/types/kitchen.stock.types";
import mongoose from "mongoose";

const InventoryDeductionRunSchema = new mongoose.Schema<
  IInventoryDeductionRunDocument,
  IInventoryDeductionRunModel
>(
  {
    kitchenDate: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: Object.values(DeductionRunStatus),
      default: DeductionRunStatus.Processing,
      required: true,
    },
    attemptCount: { type: Number, default: 0 },
    processedAt: { type: Date, default: null },
    lastError: { type: String, default: null },
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

const InventoryDeductionRunModel = mongoose.model<
  IInventoryDeductionRunDocument,
  IInventoryDeductionRunModel
>("Inventory Deduction Run", InventoryDeductionRunSchema);

export default InventoryDeductionRunModel;
