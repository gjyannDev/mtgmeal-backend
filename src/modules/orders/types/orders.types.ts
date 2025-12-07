import mongoose, { ClientSession } from "mongoose";
import { MetaDataValueTypes } from "../../payments/payment.schema";
import { ISaleTransaction, SaleTransactionDTO } from "../../sales/types/sales.types";

export enum SubscriptionStatus {
  Active = "active",
  Cancelled = "cancelled",
  Completed = "completed",
}

export enum OrderStatus {
  Scheduled = "scheduled",
  Delivered = "delivered",
  Cancelled = "cancelled",
}

export interface ISubscription extends Document {
  userId: mongoose.Types.ObjectId;
  mealPlanId: mongoose.Types.ObjectId;
  saleTransactionId: mongoose.Types.ObjectId;
  mealPlanName: string;
  mealsPerday: number;
  calories: number;
  quantity: number;
  startDate: Date;
  endDate: Date;
  daysOccurences: number;
  deliveryWindow: string;
  deliveryType: string;
  subscriptionStatus: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrder extends Document {
  userId: mongoose.Schema.Types.ObjectId;
  subscriptionId: mongoose.Schema.Types.ObjectId;
  saleTransactionId: mongoose.Schema.Types.ObjectId;
  mealPlanName: string;
  deliveryDate: string;
  deliveryWindow: string;
  deliveryType: string;
  orderStatus: OrderStatus;
  amount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateSubscriptionParams = {
  metaData: MetaDataValueTypes;
  saleTransactionData: ISaleTransaction;
  session: ClientSession;
};
