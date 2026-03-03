import mongoose, { ClientSession, Document, Model } from "mongoose";
import { MetaDataValueTypes } from "../../payments/payment.schema";
import { SessionData } from "../../payments/types/payment.types";
import { ISaleTransactionDocument } from "../../sales/types/sales.types";
import { MenuSlots } from "@/modules/meal-plans/types/meal.plan.types";

export enum SubscriptionStatus {
  Active = "active",
  Cancelled = "cancelled",
  Completed = "completed",
}

export enum OrderStatus {
  Scheduled = "scheduled",
  InKitchen = "in_kitchen",
  Prepared = "prepared",
  Assigned = "assigned",
  OutForDelivery = "out_for_delivery",
  Delivered = "delivered",
  PickedUp = "picked_up",
  Cancelled = "cancelled",
  OnHold = "on_hold",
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
  extends ISubscription, Document, ISubscriptionMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubscriptionModel extends Model<
  ISubscriptionDocument,
  {},
  ISubscriptionMethods
> {}

export interface IOrderMealIngredient {
  ingredientId: mongoose.Types.ObjectId;
  ingredientName: string;
  quantity: number;
  unit: string;
}

export interface IOrderMealSnapshot {
  mealId: mongoose.Types.ObjectId;
  mealName: string;
  mealCategoryId: mongoose.Types.ObjectId;
  ingredients: IOrderMealIngredient[];
  allergenTags: string[];
  // nutritional?: { calories: number; protein: number; carbs: number; fats: number }; // optional
}

export interface IOrderMeal {
  slot: MenuSlots;
  snapshot: IOrderMealSnapshot;
  // servings?: number; // optional
}

export interface IOrder {
  userId: mongoose.Types.ObjectId;
  subscriptionId: mongoose.Types.ObjectId;
  saleTransactionId: mongoose.Types.ObjectId;
  addressId: mongoose.Types.ObjectId;
  mealPlanName: string;
  deliveryDate: string;
  deliveryWindow: string;
  deliveryType: string;
  deliveryArea: string;
  orderStatus: OrderStatus;
  amount: number;
  paymentIntentId: string;
  kitchenDate: string;
  meals: IOrderMeal[];
  deliveryTaskId: mongoose.Types.ObjectId | null;
  customerNotes?: string;
  numberOfMeals?: number;
  calories?: number;
  holdAttempts: number;
  originalDeliveryDate?: string;
}

export interface IOrderMethods {}

export interface IOrderDocument extends IOrder, Document, IOrderMethods {
  _id: mongoose.Types.ObjectId;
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

export type DKVOrderTableParams = {
  kitchenDate: string;
  deliveryArea?: string;
  deliveryWindow?: string;
  customerNotes?: "with_notes" | "without_notes";
  pageIndex: number;
  pageSize: number;
};
