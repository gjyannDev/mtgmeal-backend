import mongoose from "mongoose";
import {
  IRiderProfileDocument,
  IRiderProfileModel,
} from "../types/delivery-task.types";

const RiderProfileSchema = new mongoose.Schema<
  IRiderProfileDocument,
  IRiderProfileModel
>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    deliveryAreas: [{ type: String, required: true }],
    availableWindows: [{ type: String, required: true }],
    vehicleType: { type: String, default: "" },
    vehiclePlateNumber: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    phoneNumber: { type: String, default: "" },
    riderName: { type: String, default: null },
  },
  { timestamps: true }
);

// Index for efficient querying by delivery area
RiderProfileSchema.index({ deliveryAreas: 1, isActive: 1 });
RiderProfileSchema.index({ userId: 1 });

const RiderProfile = mongoose.model<IRiderProfileDocument, IRiderProfileModel>(
  "RiderProfile",
  RiderProfileSchema
);

export default RiderProfile;
