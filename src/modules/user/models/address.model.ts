import mongoose, { Schema } from "mongoose";
import { IAddressDocument, IAddressModel } from "../types/user.types";

const addressSchema = new mongoose.Schema<IAddressDocument, IAddressModel>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fullName: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
    phone: { type: String },
    isDefault: { type: Boolean, default: false },
    email: { type: String, required: true },
  },
  { timestamps: true }
);

const AddressModel = mongoose.model<IAddressDocument, IAddressModel>(
  "Address",
  addressSchema
);

export default AddressModel;
