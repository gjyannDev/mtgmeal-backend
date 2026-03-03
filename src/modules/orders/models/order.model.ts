import mongoose from "mongoose";
import {
  IOrderDocument,
  IOrderModel,
  OrderStatus,
} from "../types/orders.types";
import { MenuSlots } from "@/modules/meal-plans/types/meal.plan.types";

const OrderMealIngredientSchema = new mongoose.Schema(
  {
    ingredientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    ingredientName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
  },
  { _id: false },
);

const OrderMealSnapshotSchema = new mongoose.Schema(
  {
    mealId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meals",
      required: true,
    },
    mealName: { type: String, required: true },
    mealCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MealCategory",
      required: true,
    },
    nutritional: {
      calories: Number,
      protein: Number,
      carbs: Number,
      fats: Number,
    },
    ingredients: { type: [OrderMealIngredientSchema], default: [] },
    allergenTags: { type: [String], default: [] },
  },
  { _id: false },
);

const OrderMealSchema = new mongoose.Schema(
  {
    slot: {
      type: String,
      enum: MenuSlots,
      required: true,
    },
    snapshot: { type: OrderMealSnapshotSchema, required: true },
    // servings: { type: Number, default: 1 }, // optional
  },
  { _id: false },
);

const OrderSchema = new mongoose.Schema<IOrderDocument, IOrderModel>(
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
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: true,
    },
    mealPlanName: { type: String, required: true },
    deliveryDate: { type: String, required: true },
    deliveryWindow: String,
    deliveryType: String,
    deliveryArea: String,
    orderStatus: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.Scheduled,
    },
    deliveryTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryTask",
      default: null,
    },
    amount: { type: Number, required: true },
    paymentIntentId: { type: String, required: true },
    kitchenDate: { type: String, required: true },
    meals: { type: [OrderMealSchema], default: [] },
    customerNotes: { type: String, default: "" },
    numberOfMeals: { type: Number, default: 0 },
    calories: { type: Number, default: 0 },
    holdAttempts: { type: Number, default: 0 },
    originalDeliveryDate: { type: String, default: null },
  },
  { timestamps: true },
);

const Order = mongoose.model<IOrderDocument, IOrderModel>(
  "Orders",
  OrderSchema,
);

export default Order;
