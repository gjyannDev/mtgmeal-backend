import mongoose from "mongoose";
import { ISaleTransaction } from "../types/sales.types";

const saleTransactionSchema = new mongoose.Schema<ISaleTransaction>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    paymentIntentId: {
      type: String,
      required: true,
    },
    paymentEventId: {
      type: String,
      required: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, required: true },
    customerEmail: { type: String, default: null },
    customerName: { type: String, default: null },
    paymentMethodTypes: { type: [String], required: true },
    paymentMethodUsed: { type: String, required: true },
    mealPlanName: { type: String, required: true },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

saleTransactionSchema.index({ paymentIntentId: 1 }, { unique: true });
saleTransactionSchema.index({ paymentEventId: 1 }, { unique: true });

const SaleTransactions = mongoose.model<ISaleTransaction>(
  "Sale Transactions",
  saleTransactionSchema
);

export default SaleTransactions;
