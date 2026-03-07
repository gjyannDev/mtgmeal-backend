import mongoose, { ClientSession, Document, Model } from "mongoose";
import { SessionData } from "../../payments/types/payment.types";

// Period filter for analytics
export type PeriodFilter =
  | "this_week"
  | "this_month"
  | "this_year"
  | "all_time"
  | "custom";

// Date range for custom filtering
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Analytics filter parameters - supports both period and custom date range
export interface AnalyticsFilterParams {
  period?: PeriodFilter;
  startDate?: string | Date;
  endDate?: string | Date;
}

export interface ISaleTransaction {
  userId: mongoose.Schema.Types.ObjectId;
  transactionId: string;
  invoiceNumber: string;
  paymentIntentId: string;
  paymentId: string;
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
  paymentId: string;
};

export type SaveSaleTransaction = {
  checkoutData: SessionData;
  paymentEventId: string;
  session: ClientSession;
  paymentId: string;
};
