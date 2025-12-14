import mongoose from "mongoose";
import { IDeliveryAreaDocument, IDeliveryAreaModel } from "../types/user.types";

const deliveryAreaSchema = new mongoose.Schema<
  IDeliveryAreaDocument,
  IDeliveryAreaModel
>(
  {
    areaName: { type: String, required: true, unique: true },
    deliveryFee: { type: Number, required: true },
  },
  { timestamps: true }
);

const DeliveryArea = mongoose.model<IDeliveryAreaDocument, IDeliveryAreaModel>(
  "DeliveryArea",
  deliveryAreaSchema
);

export default DeliveryArea;
