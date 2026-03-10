import { AddressSchema } from "@/modules/user/user.schema";
import { IHealthProfile } from "@/modules/ai-recommendation/types/ai-recommendation.types";
import mongoose, { Document, Model } from "mongoose";
import z from "zod";

export enum UserRole {
  Customer = "customer",
  Admin = "admin",
  Rider = "rider",
  Kitchen = "kitchen",
}

export interface IUser {
  userId: mongoose.Types.ObjectId;
  email: string;
  password: string;
  verified: boolean;
  role: string;
  healthProfile?: IHealthProfile | null;
  onboardingCompleted: boolean;
  lastLoginAt: Date | null;
  isAnonymized: boolean;
}

export interface IUserMethods {
  comparePassword(val: string): Promise<boolean>;
  omitPassword(): Omit<IUser, "password">;
}

export interface IUserDocument extends IUser, Document, IUserMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserModel extends Model<IUserDocument, {}, IUserMethods> {}

export type CreateAccountParams = {
  email: string;
  password: string;
  role: UserRole;
  userAgent?: string;
};

export type SignInAccountParams = {
  email: string;
  password: string;
  role: UserRole;
  userAgent?: string;
};

export type SignInAccountOpts = {
  allowedRoles?: UserRole[];
};

//User Address Types
export type CoordinatesAccuracy =
  | "rooftop"
  | "street"
  | "city"
  | "none"
  | "manual";

export interface IAddress {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  line1: string;
  line2: string;
  postalCode: string;
  state: string;
  isDefault: boolean;
  coordinates?: {
    latitude: number | null;
    longitude: number | null;
    accuracy?: CoordinatesAccuracy;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAddressMethods {}

export interface IAddressDocument extends IAddress, Document, IAddressMethods {}

export interface IAddressModel extends Model<
  IAddressDocument,
  {},
  IAddressMethods
> {}

export type AddressValueType = z.infer<typeof AddressSchema>;

// Delivery Area
export interface IDeliveryArea {
  areaName: string;
  deliveryFee: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDelieryAreaMethods {}

export interface IDeliveryAreaDocument
  extends IDeliveryArea, Document, IDelieryAreaMethods {}

export interface IDeliveryAreaModel extends Model<
  IDeliveryAreaDocument,
  {},
  IDelieryAreaMethods
> {}
