import mongoose from "mongoose";

export interface ISaleTransaction extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleTransactionsResponse {
  transaction: ISaleTransaction | null;
  created: boolean;
  retryScheduled?: boolean;
}

export type PaymentWebhookJob = {
  sessionData: any;
  paymentEventId: string;
};
