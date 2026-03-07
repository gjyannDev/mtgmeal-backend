import mongoose from "mongoose";
import {
  ISaleTransactionDocument,
  ISaleTransactionModel,
} from "../types/sales.types";

const saleTransactionSchema = new mongoose.Schema<
  ISaleTransactionDocument,
  ISaleTransactionModel
>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    paymentIntentId: {
      type: String,
      required: true,
      index: true,
      unique: true,
    },
    paymentId: {
      type: String,
      required: true,
      index: true,
      unique: true,
    },
    paymentEventId: {
      type: String,
      required: true,
      index: true,
      unique: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, required: true },
    customerEmail: { type: String, default: null },
    customerName: { type: String, default: null },
    paymentMethodTypes: { type: [String], required: true },
    paymentMethodUsed: { type: String, required: true },
    mealPlanName: { type: String, required: true },
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    transactionDate: { type: String, required: true },
  },
  { timestamps: true },
);

const SaleTransactions = mongoose.model<
  ISaleTransactionDocument,
  ISaleTransactionModel
>("Sale Transactions", saleTransactionSchema);

export default SaleTransactions;
