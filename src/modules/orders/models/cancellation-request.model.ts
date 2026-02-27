import mongoose from "mongoose";
import {
  CancellationReason,
  CancellationRequestStatus,
  ICancellationRequestDocument,
  ICancellationRequestModel,
} from "../types/cancellation-request.types";

const CancellationRequestSchema = new mongoose.Schema<
  ICancellationRequestDocument,
  ICancellationRequestModel
>(
  {
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscriptions",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: {
      type: String,
      enum: Object.values(CancellationReason),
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
      enum: Object.values(CancellationRequestStatus),
      default: CancellationRequestStatus.Pending,
    },
    processedAt: { type: Date, default: null },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    adminNotes: { type: String, default: "" },
    refundId: { type: String, default: null },
  },
  { timestamps: true },
);

// Index for efficient querying
CancellationRequestSchema.index({ subscriptionId: 1 });
CancellationRequestSchema.index({ userId: 1 });
CancellationRequestSchema.index({ status: 1, createdAt: -1 });

const CancellationRequest = mongoose.model<
  ICancellationRequestDocument,
  ICancellationRequestModel
>("CancellationRequest", CancellationRequestSchema);

export default CancellationRequest;
