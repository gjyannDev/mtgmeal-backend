import mongoose from "mongoose";
import {
  IDeliveryLabelDocument,
  IDeliveryLabelModel,
  LabelTokenStatus,
  QrScanAction,
} from "../types/delivery-label.types";

const ScanHistoryEntrySchema = new mongoose.Schema(
  {
    scannedAt: { type: Date, required: true },
    riderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RiderProfile",
      default: null,
    },
    action: {
      type: String,
      enum: Object.values(QrScanAction),
      required: true,
    },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, default: null },
    ipAddress: { type: String, default: null },
  },
  { _id: false },
);

const DeliveryLabelSchema = new mongoose.Schema<
  IDeliveryLabelDocument,
  IDeliveryLabelModel
>(
  {
    deliveryTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryTask",
      required: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Orders",
      required: true,
      unique: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    validDate: {
      type: String,
      required: true,
      index: true,
    },
    tokenStatus: {
      type: String,
      enum: Object.values(LabelTokenStatus),
      default: LabelTokenStatus.Active,
    },
    usedAt: { type: Date, default: null },
    generatedAt: { type: Date, default: Date.now },
    scanHistory: {
      type: [ScanHistoryEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
);

DeliveryLabelSchema.index({ deliveryTaskId: 1, validDate: 1 });
DeliveryLabelSchema.index({ orderId: 1, validDate: 1 });
DeliveryLabelSchema.index({ tokenStatus: 1, validDate: 1 });

const DeliveryLabel = mongoose.model<
  IDeliveryLabelDocument,
  IDeliveryLabelModel
>("DeliveryLabel", DeliveryLabelSchema);

export default DeliveryLabel;
