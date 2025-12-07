import mongoose from "mongoose";

export enum SubscriptionStatus {
  Active = "active",
  Cancelled = "cancelled",
  Completed = "completed",
}

export interface ISubscription extends Document {
  customerId: mongoose.Types.ObjectId;
  saleTransactionId: string;
  startDate: Date;
  subscriptionStatus: string;
  daysOccurences: number;
  createdAt: Date;
  updatedAt: Date;
}
