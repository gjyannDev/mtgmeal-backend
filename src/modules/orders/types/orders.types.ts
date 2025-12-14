import mongoose, { ClientSession } from "mongoose";
import { MetaDataValueTypes } from "../../payments/payment.schema";
import { SessionData } from "../../payments/types/payment.types";
import { ISaleTransactionDocument } from "../../sales/types/sales.types";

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

export type DeliveryWindow = "AM" | "PM";

export interface ISubscription extends Document {
  _id: mongoose.Schema.Types.ObjectId;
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
  deliveryDates: string[];
  kitchenDates: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrder extends Document {
  _id: mongoose.Schema.Types.ObjectId;
  userId: mongoose.Schema.Types.ObjectId;
  subscriptionId: mongoose.Schema.Types.ObjectId;
  saleTransactionId: mongoose.Schema.Types.ObjectId;
  mealPlanName: string;
  deliveryDate: string;
  deliveryWindow: string;
  deliveryType: string;
  deliveryArea: string;
  orderStatus: OrderStatus;
  amount: number;
  paymentIntentId: string;
  kitchenDate: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateSubscriptionParams = {
  metaData: MetaDataValueTypes;
  saleTransactionData: ISaleTransactionDocument;
  session: ClientSession;
};

export type CreateOrderParams = {
  subscriptionData: ISubscription;
  saleTransactionData: ISaleTransactionDocument;
  sessionData: SessionData;
  session: ClientSession;
};

export type DeliveryWithKitchen = {
  deliveryDate: string; // scheduled day (YYYY-MM-DD)
  kitchenDate: string; // cooking day (YYYY-MM-DD)
};
