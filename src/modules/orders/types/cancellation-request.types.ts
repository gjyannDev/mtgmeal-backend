import mongoose, { Document, Model } from "mongoose";

// ============ Cancellation Request Status Enum ============
export enum CancellationRequestStatus {
  Pending = "pending",
  Approved = "approved",
  Rejected = "rejected",
  RefundFailed = "refund_failed",
}

// ============ Cancellation Reason Enum ============
export enum CancellationReason {
  ChangeOfPlans = "change_of_plans",
  Unsatisfied = "unsatisfied",
  TooExpensive = "too_expensive",
  FoundBetterOption = "found_better_option",
  PersonalReasons = "personal_reasons",
  Other = "other",
}

// ============ Cancellation Request Interface ============
export interface ICancellationRequest {
  subscriptionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  reason: CancellationReason;
  reasonDetails?: string;
  totalDays: number;
  daysUsed: number;
  daysRemaining: number;
  totalAmount: number;
  amountUsed: number;
  refundAmount: number;
  cancellationFee: number;
  paymentId: string;
  status: CancellationRequestStatus;
  processedAt?: Date;
  processedBy?: mongoose.Types.ObjectId;
  adminNotes?: string;
  refundId?: string;
}

export interface ICancellationRequestMethods {}

export interface ICancellationRequestDocument
  extends ICancellationRequest, Document, ICancellationRequestMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICancellationRequestModel extends Model<
  ICancellationRequestDocument,
  {},
  ICancellationRequestMethods
> {}

// ============ Service Params Types ============
export type CreateCancellationRequestParams = {
  subscriptionId: string;
  userId: string;
  reason: CancellationReason;
  reasonDetails?: string;
};

export type ProcessCancellationRequestParams = {
  requestId: string;
  status: CancellationRequestStatus;
  adminNotes?: string;
  /** Pass null when the action is performed automatically by the system (e.g. auto-approve job). */
  processedBy: string | null;
};

export type GetCancellationRequestsParams = {
  status?: CancellationRequestStatus;
  pageIndex: number;
  pageSize: number;
};

export type RefundCalculation = {
  totalDays: number;
  daysUsed: number;
  daysRemaining: number;
  totalAmount: number;
  amountUsed: number;
  cancellationFee: number;
  refundAmount: number;
};
