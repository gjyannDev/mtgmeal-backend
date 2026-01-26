import mongoose, { ClientSession, Document, Model } from "mongoose";
import { SessionData } from "../../payments/types/payment.types";

export interface ISaleTransaction {
  userId: mongoose.Schema.Types.ObjectId;
  paymentIntentId: string;
  paymentEventId: string;
  amount: number;
  currency: string;
  status: string;
  customerEmail: string | null;
  customerName: string | null;
  paymentMethodTypes: string[];
  paymentMethodUsed: string | null;
  mealPlanName: string;
  addressId: mongoose.Schema.Types.ObjectId;
  metadata: mongoose.Schema.Types.Mixed;
  transactionDate: string;
}

export interface ISaleTransactionMethods {}

export interface ISaleTransactionDocument
  extends ISaleTransaction, Document, ISaleTransactionMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISaleTransactionModel extends Model<
  ISaleTransactionDocument,
  {},
  ISaleTransactionMethods
> {}

export type SaleTransactionDTO = Omit<ISaleTransaction, "_id" | "userId"> & {
  id: mongoose.Schema.Types.ObjectId;
};

export interface SaleTransactionsResponse {
  transaction: ISaleTransactionDocument | null;
  created: boolean;
  retryScheduled?: boolean;
}

export type PaymentWebhookJob = {
  sessionData: any;
  paymentEventId: string;
};

export type SaveSaleTransaction = {
  checkoutData: SessionData;
  paymentEventId: string;
  session: ClientSession;
};
