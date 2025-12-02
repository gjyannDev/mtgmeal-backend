import mongoose from "mongoose";

const deliveryAreaSchema = new mongoose.Schema(
  {
    areaName: { type: String, required: true, unique: true },
    deliveryFee: { type: Number, required: true },
  },
  { timestamps: true }
);

const DeliveryArea = mongoose.model("DeliveryArea", deliveryAreaSchema);

export default DeliveryArea;
