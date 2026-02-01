import mongoose, { Document, Model } from "mongoose";

export enum FeedbackStatus {
  New = "new",
  Read = "read",
  Resolved = "resolved",
}

export enum FeedbackCategory {
  General = "general",
  Support = "support",
  Complaint = "complaint",
  Suggestion = "suggestion",
  Other = "other",
}

export interface ICustomerFeedback {
  userId?: mongoose.Types.ObjectId;
  customerName: string;
  email: string;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
}

export interface ICustomerFeedbackMethods {}

export interface ICustomerFeedbackDocument
  extends ICustomerFeedback, Document, ICustomerFeedbackMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICustomerFeedbackModel extends Model<
  ICustomerFeedbackDocument,
  {},
  ICustomerFeedbackMethods
> {}

export interface CustomerStatsResponse {
  totalCustomers: number;
  activeSubscriptions: number;
  totalFeedbacks: number;
}
