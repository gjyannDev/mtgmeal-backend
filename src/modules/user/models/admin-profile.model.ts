import mongoose from "mongoose";
import {
  IAdminProfileDocument,
  IAdminProfileModel,
} from "../types/admin-profile.types";

const AdminProfileSchema = new mongoose.Schema<
  IAdminProfileDocument,
  IAdminProfileModel
>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true },
    phoneNumber: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

AdminProfileSchema.index({ userId: 1 });

const AdminProfile = mongoose.model<IAdminProfileDocument, IAdminProfileModel>(
  "AdminProfile",
  AdminProfileSchema,
);

export default AdminProfile;
