import mongoose from "mongoose";
import {
  IOrderDocument,
  IOrderModel,
  OrderStatus,
} from "../types/orders.types";

const orderSchema = new mongoose.Schema<IOrderDocument, IOrderModel>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },
    saleTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale Transactions",
      required: true,
    },
    mealPlanName: { type: String, required: true },
    deliveryDate: { type: String, required: true },
    deliveryWindow: String,
    deliveryType: String,
    deliveryArea: String,
    orderStatus: {
      type: String,
      enum: OrderStatus,
      default: OrderStatus.Scheduled,
    },
    amount: { type: Number, required: true },
    paymentIntentId: { type: String, required: true },
    kitchenDate: { type: String, required: true },
  },
  { timestamps: true }
);

const Order = mongoose.model<IOrderDocument, IOrderModel>(
  "Orders",
  orderSchema
);

export default Order;
