import { Response } from "express";
import { SignOptions } from "jsonwebtoken";
import mongoose, { Document, Model } from "mongoose";

export const enum VerificationCodeType {
  EmailVerification = "email_verification",
  PasswordReset = "password_reset",
}

export interface IVerificationCode extends Document {
  userId: mongoose.Types.ObjectId;
  type: VerificationCodeType;
  code?: string;
  attempts?: number;
  createdAt: Date;
  expiresAt: Date;
}

export interface IVerificationMethods {}

export interface IVerificationCodeDocument
  extends IVerificationCode, Document, IVerificationMethods {
  _id: mongoose.Types.ObjectId;
}

export interface IVerificationCodeModel extends Model<
  IVerificationCodeDocument,
  {},
  IVerificationMethods
> {}

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  userAgent?: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface ISessionMethods {}

export interface ISessionDocument extends ISession, Document, ISessionMethods {
  _id: mongoose.Types.ObjectId;
}

export interface ISessionModel extends Model<
  ISessionDocument,
  {},
  ISessionMethods
> {}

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
};

export type ResetPasswordParams = {
  email: string;
  code: string;
  password: string;
};

export type ResetPasswordByUserIdParams = {
  password: string;
  userId: string;
};

export type ResetPasswordSelfServiceParams = {
  userId: string;
  currentPassword: string;
  newPassword: string;
};

// Pending Signup Types (Deferred Account Creation)
export interface IPendingSignup extends Document {
  email: string;
  password: string;
  role: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface IPendingSignupMethods {}

export interface IPendingSignupDocument
  extends IPendingSignup, Document, IPendingSignupMethods {
  _id: mongoose.Types.ObjectId;
}

export interface IPendingSignupModel extends Model<
  IPendingSignupDocument,
  {},
  IPendingSignupMethods
> {}

export type VerifyOTPParams = {
  email: string;
  code: string;
  userAgent?: string;
};
