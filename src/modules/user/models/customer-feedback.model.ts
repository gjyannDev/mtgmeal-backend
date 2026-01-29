import mongoose, { Schema } from "mongoose";
import {
  FeedbackCategory,
  FeedbackStatus,
  ICustomerFeedbackDocument,
  ICustomerFeedbackModel,
} from "../types/customer-feedback.types";

const customerFeedbackSchema = new Schema<
  ICustomerFeedbackDocument,
  ICustomerFeedbackModel
>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    customerName: { type: String, required: true },
    email: { type: String, required: true },
    category: {
      type: String,
      enum: Object.values(FeedbackCategory),
      default: FeedbackCategory.General,
      required: true,
    },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(FeedbackStatus),
      default: FeedbackStatus.New,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

const CustomerFeedbackModel = mongoose.model<
  ICustomerFeedbackDocument,
  ICustomerFeedbackModel
>("CustomerFeedback", customerFeedbackSchema);

export default CustomerFeedbackModel;
