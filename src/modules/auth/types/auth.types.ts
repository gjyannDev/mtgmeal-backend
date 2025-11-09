import { Response } from "express";
import { SignOptions } from "jsonwebtoken";
import mongoose from "mongoose";

export const enum VerificationCodeType {
  EmailVerification = "email_verification",
  PasswordReset = "password_reset",
}

export interface IVerification extends Document {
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

export type SetAuthCookiesParams = {
  res: Response;
  access_token: string;
  refresh_token: string;
};

export type SignOptionsAndSecret = SignOptions & {
  secret: string;
};

export type sendEmailParams = {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type ResetPasswordParams = {
  password: string,
  verificationCode: string
}
