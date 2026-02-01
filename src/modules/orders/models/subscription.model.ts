import mongoose from "mongoose";
import {
  ISubscriptionDocument,
  ISubscriptionModel,
  SubscriptionStatus,
} from "../types/orders.types";

const subscriptionSchema = new mongoose.Schema<
  ISubscriptionDocument,
  ISubscriptionModel
>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    mealPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meal Plan Category",
      required: true,
    },
    saleTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale Transactions",
      required: true,
    },
    mealPlanName: { type: String, required: true },
    mealsPerday: { type: Number, required: true },
    calories: { type: Number, required: true },
    quantity: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    daysOccurences: { type: Number, requred: true },
    deliveryWindow: { type: String, required: true },
    deliveryType: { type: String, required: true },
    subscriptionStatus: {
      type: String,
      enum: SubscriptionStatus,
      default: SubscriptionStatus.Active,
    },
    deliveryDates: { type: [String], required: true },
    kitchenDates: { type: [String], required: true },
  },
  { timestamps: true },
);

subscriptionSchema.index({ saleTransactionId: 1 }, { unique: true });

const Subscription = mongoose.model<ISubscriptionDocument, ISubscriptionModel>(
  "Subscriptions",
  subscriptionSchema,
);

export default Subscription;
