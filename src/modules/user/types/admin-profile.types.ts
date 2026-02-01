import mongoose, { Document, Model } from "mongoose";

// ============ Admin Profile Interface ============
export interface IAdminProfile {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  phoneNumber: string;
  isActive: boolean;
}

export interface IAdminProfileMethods {}

export interface IAdminProfileDocument
  extends IAdminProfile, Document, IAdminProfileMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAdminProfileModel extends Model<
  IAdminProfileDocument,
  {},
  IAdminProfileMethods
> {}
