import mongoose, { Document, Model, Types } from "mongoose";

export enum PurchaseRequestStatus {
  Draft = "draft",
  Approved = "approved",
  Ordered = "ordered",
  Received = "received",
  Cancelled = "cancelled",
}

export interface IPurchaseRequestItem {
  itemId: Types.ObjectId;
  itemName: string;
  unit: string;
  orderQty: number;
  unitCost: number | null;
  totalCost: number | null;
  currentStock: number;
  priority: string;
}

export interface IPurchaseRequest {
  referenceNumber: string;
  items: IPurchaseRequestItem[];
  status: PurchaseRequestStatus;
  notes: string | null;
  totalItems: number;
  totalEstimatedCost: number | null;
  generatedBy: Types.ObjectId;
  approvedBy: Types.ObjectId | null;
  approvedAt: Date | null;
  sourceReportRef: string | null;
}

export interface IPurchaseRequestMethods {}

export interface IPurchaseRequestDocument
  extends IPurchaseRequest, Document, IPurchaseRequestMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPurchaseRequestModel extends Model<
  IPurchaseRequestDocument,
  {},
  IPurchaseRequestMethods
> {}
