"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const orders_types_1 = require("../types/orders.types");
const meal_plan_types_1 = require("../../../modules/meal-plans/types/meal.plan.types");
const OrderMealIngredientSchema = new mongoose_1.default.Schema({
    ingredientId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
    },
    ingredientName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
}, { _id: false });
const OrderMealSnapshotSchema = new mongoose_1.default.Schema({
    mealId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meals",
        required: true,
    },
    mealName: { type: String, required: true },
    mealCategoryId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
}, { _id: false });
const OrderMealSchema = new mongoose_1.default.Schema({
    slot: {
        type: String,
        enum: meal_plan_types_1.MenuSlots,
        required: true,
    },
    snapshot: { type: OrderMealSnapshotSchema, required: true },
    // servings: { type: Number, default: 1 }, // optional
}, { _id: false });
const OrderSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    subscriptionId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Subscription",
        required: true,
    },
    saleTransactionId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Sale Transactions",
        required: true,
    },
    addressId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
        enum: Object.values(orders_types_1.OrderStatus),
        default: orders_types_1.OrderStatus.Scheduled,
    },
    deliveryTaskId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
}, { timestamps: true });
const Order = mongoose_1.default.model("Orders", OrderSchema);
exports.default = Order;
