"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const cancellation_request_types_1 = require("../types/cancellation-request.types");
const CancellationRequestSchema = new mongoose_1.default.Schema({
    subscriptionId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Subscriptions",
        required: true,
    },
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    reason: {
        type: String,
        enum: Object.values(cancellation_request_types_1.CancellationReason),
        required: true,
    },
    reasonDetails: { type: String, default: "" },
    totalDays: { type: Number, required: true },
    daysUsed: { type: Number, required: true },
    daysRemaining: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    amountUsed: { type: Number, required: true },
    refundAmount: { type: Number, required: true },
    cancellationFee: { type: Number, required: true, default: 0 },
    paymentId: { type: String, required: true },
    status: {
        type: String,
        enum: Object.values(cancellation_request_types_1.CancellationRequestStatus),
        default: cancellation_request_types_1.CancellationRequestStatus.Pending,
    },
    processedAt: { type: Date, default: null },
    processedBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    adminNotes: { type: String, default: "" },
    refundId: { type: String, default: null },
}, { timestamps: true });
// Index for efficient querying
CancellationRequestSchema.index({ subscriptionId: 1 });
CancellationRequestSchema.index({ userId: 1 });
CancellationRequestSchema.index({ status: 1, createdAt: -1 });
const CancellationRequest = mongoose_1.default.model("CancellationRequest", CancellationRequestSchema);
exports.default = CancellationRequest;
