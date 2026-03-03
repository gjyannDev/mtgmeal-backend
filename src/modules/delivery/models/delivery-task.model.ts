import mongoose from "mongoose";
import {
  DeliveryTaskStatus,
  IDeliveryTaskDocument,
  IDeliveryTaskModel,
} from "../types/delivery-task.types";

const DeliveryTaskSchema = new mongoose.Schema<
  IDeliveryTaskDocument,
  IDeliveryTaskModel
>(
  {
    orderIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Orders",
        required: true,
      },
    ],
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Address",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedRiderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RiderProfile",
      default: null,
    },
    deliveryArea: { type: String, required: true },
    deliveryWindow: { type: String, required: true },
    deliveryDate: { type: String, required: true },
    taskStatus: {
      type: String,
      enum: Object.values(DeliveryTaskStatus),
      default: DeliveryTaskStatus.Pending,
    },
    notes: { type: String, default: "" },
    mealPlanName: { type: String, default: "" },
    mealsPerDay: { type: Number, default: 0 },
    calories: { type: Number, default: 0 },
    completedAt: { type: Date, default: null },
    proofOfDeliveryUrl: { type: String, default: null },
    coordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      accuracy: {
        type: String,
        enum: ["rooftop", "street", "city", "none", "manual"],
        default: "none",
      },
    },
    routeSequence: { type: Number, default: null },
    holdReason: { type: String, default: "" },
    originalDeliveryDate: { type: String, default: null },
  },
  { timestamps: true },
);

// Compound index for efficient querying
DeliveryTaskSchema.index(
  { userId: 1, deliveryArea: 1, deliveryWindow: 1, deliveryDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      taskStatus: { $nin: ["completed", "cancelled", "on_hold"] },
    },
  },
);
DeliveryTaskSchema.index({ assignedRiderId: 1, taskStatus: 1 });
DeliveryTaskSchema.index({ userId: 1, addressId: 1, deliveryDate: 1 });

const DeliveryTask = mongoose.model<IDeliveryTaskDocument, IDeliveryTaskModel>(
  "DeliveryTask",
  DeliveryTaskSchema,
);

export default DeliveryTask;
