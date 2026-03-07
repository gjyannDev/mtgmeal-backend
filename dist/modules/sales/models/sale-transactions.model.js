"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const saleTransactionSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    transactionId: {
        type: String,
        unique: true,
        sparse: true,
    },
    invoiceNumber: {
        type: String,
        unique: true,
        sparse: true,
    },
    paymentIntentId: {
        type: String,
        required: true,
        index: true,
        unique: true,
    },
    paymentId: {
        type: String,
        required: true,
        index: true,
        unique: true,
    },
    paymentEventId: {
        type: String,
        required: true,
        index: true,
        unique: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, required: true },
    customerEmail: { type: String, default: null },
    customerName: { type: String, default: null },
    paymentMethodTypes: { type: [String], required: true },
    paymentMethodUsed: { type: String, required: true },
    mealPlanName: { type: String, required: true },
    addressId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Address",
        required: true,
    },
    metadata: {
        type: mongoose_1.default.Schema.Types.Mixed,
        default: {},
    },
    transactionDate: { type: String, required: true },
}, { timestamps: true });
const SaleTransactions = mongoose_1.default.model("Sale Transactions", saleTransactionSchema);
exports.default = SaleTransactions;
