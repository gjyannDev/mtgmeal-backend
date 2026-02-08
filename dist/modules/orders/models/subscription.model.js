"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const orders_types_1 = require("../types/orders.types");
const subscriptionSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    mealPlanId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meal Plan Category",
        required: true,
    },
    saleTransactionId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
        enum: orders_types_1.SubscriptionStatus,
        default: orders_types_1.SubscriptionStatus.Active,
    },
    deliveryDates: { type: [String], required: true },
    kitchenDates: { type: [String], required: true },
}, { timestamps: true });
subscriptionSchema.index({ saleTransactionId: 1 }, { unique: true });
const Subscription = mongoose_1.default.model("Subscriptions", subscriptionSchema);
exports.default = Subscription;
