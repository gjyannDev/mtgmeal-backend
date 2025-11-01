import { Response } from "express";
import mongoose from "mongoose";

export interface IVerfication extends Document {
  userId: mongoose.Types.ObjectId;
  type: VerificationCodeType;
  expiresAt: Date;
  createdAt: Date;
}

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  userAgent?: string;
  createdAt: Date;
  expiresAt: Date;
}

export enum UserRole {
  Customer = "customer",
  Admin = "admin",
  Rider = "rider",
  Kitchen = "kitchen",
}

export const enum VerificationCodeType {
  EmailVerification = "email_verification",
  PasswordReset = "password_reset",
}

export type CreateAccountParams = {
  email: string;
  password: string;
  role: UserRole;
  userAgent?: string;
};

export type SetAuthCookiesParams = {
  res: Response;
  access_token: string;
  refresh_token: string;
};

export type SignInAccountParams = {
  email: string;
  password: string;
  role: UserRole;
  userAgent?: string;
};
