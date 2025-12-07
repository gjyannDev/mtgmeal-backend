import mongoose from "mongoose";
import { ISubscription, SubscriptionStatus } from "../types/orders.types";

const subscriptionSchema = new mongoose.Schema<ISubscription>(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    saleTransactionId: { type: String, required: true, index: true },
    startDate: { type: Date, required: true },
    subscriptionStatus: {
      type: String,
      enum: SubscriptionStatus,
      default: SubscriptionStatus.Active,
    },
    daysOccurences: { type: Number, requred: true },
  },
  { timestamps: true }
);

const Subscription = mongoose.model<ISubscription>(
  "Subscriptions",
  subscriptionSchema
);

export default Subscription;
