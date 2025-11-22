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
