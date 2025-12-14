import mongoose, { ClientSession, Document, Model } from "mongoose";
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

export interface ISubscription {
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
}

export interface ISubscriptionMethods {}

export interface ISubscriptionDocument
  extends ISubscription,
    Document,
    ISubscriptionMethods {
  _id: mongoose.Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubscriptionModel
  extends Model<ISubscriptionDocument, {}, ISubscriptionMethods> {}

export interface IOrder {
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
}

export interface IOrderMethods {}

export interface IOrderDocument extends IOrder, Document, IOrderMethods {
  _id: mongoose.Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderModel extends Model<IOrderDocument, {}, IOrderMethods> {}

export type CreateSubscriptionParams = {
  metaData: MetaDataValueTypes;
  saleTransactionData: ISaleTransactionDocument;
  session: ClientSession;
};

export type CreateOrderParams = {
  subscriptionData: ISubscriptionDocument;
  saleTransactionData: ISaleTransactionDocument;
  sessionData: SessionData;
  session: ClientSession;
};

export type DeliveryWithKitchen = {
  deliveryDate: string; // scheduled day (YYYY-MM-DD)
  kitchenDate: string; // cooking day (YYYY-MM-DD)
};
