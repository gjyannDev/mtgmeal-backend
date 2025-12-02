import mongoose from "mongoose";

export enum UserRole {
  Customer = "customer",
  Admin = "admin",
  Rider = "rider",
  Kitchen = "kitchen",
}

export interface IUser extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  password: string;
  verified: boolean;
  role: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
  omitPassword(): Pick<
    IUser,
    "userId" | "email" | "verified" | "role" | "createdAt" | "updatedAt"
  >;
}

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
export interface IAddress extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}
