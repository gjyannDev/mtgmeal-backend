import mongoose, { Document, Model } from "mongoose";

// ============ Delivery Label Token Status ============
export enum LabelTokenStatus {
  Active = "active",
  Used = "used",
  Expired = "expired",
}

// ============ QR Scan Action Types ============
export enum QrScanAction {
  View = "view",
  StatusUpdate = "status_update",
}

// ============ Scan History Entry ============
export interface IScanHistoryEntry {
  scannedAt: Date;
  riderId: mongoose.Types.ObjectId | null;
  action: QrScanAction;
  previousStatus?: string;
  newStatus?: string;
  ipAddress?: string;
}

// ============ Delivery Label Interface ============
export interface IDeliveryLabel {
  deliveryTaskId: mongoose.Types.ObjectId;
  orderId: mongoose.Types.ObjectId;
  token: string;
  validDate: string;
  tokenStatus: LabelTokenStatus;
  usedAt: Date | null;
  generatedAt: Date;
  scanHistory: IScanHistoryEntry[];
}

export interface IDeliveryLabelMethods {}

export interface IDeliveryLabelDocument
  extends IDeliveryLabel, Document, IDeliveryLabelMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDeliveryLabelModel extends Model<
  IDeliveryLabelDocument,
  {},
  IDeliveryLabelMethods
> {}

// ============ QR Token Payload (decoded JWT) ============
export type QrTokenPayload = {
  labelId: string;
  assignedRiderId: string;
  purpose: string;
  deliveryArea: string;
  deliveryWindow: string;
  role: string;
  iat?: number;
};

// ============ Service Params Types ============
export type GenerateLabelsParams = {
  deliveryDate: string;
  deliveryWindow?: string;
  deliveryArea?: string;
};

export type ValidateTokenResult = {
  isValid: boolean;
  isReadOnly: boolean;
  errorMessage?: string;
  label?: IDeliveryLabelDocument | any;
  deliveryTask?: any;
  decodedPayload?: QrTokenPayload;
};

export type UpdateStatusViaQrParams = {
  token: string;
  status: string;
  riderId?: string;
  notes?: string;
  holdReason?: string;
  ipAddress?: string;
  proofOfDeliveryUrl?: string;
};

export type LabelMealNutritional = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
};

export type LabelMeal = {
  slot: string;
  mealName: string;
  mealId: string;
  nutritional?: LabelMealNutritional;
};

export type LabelData = {
  labelId: string;
  token: string;
  taskId: string;
  orderId: string;
  orderIds: string[];
  orderCount: number;
  bagNumber: number;
  totalBags: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  deliveryDate: string;
  deliveryWindow: string;
  deliveryArea: string;
  specialInstructions?: string;
  mealPlanName?: string;
  meals: LabelMeal[];
  qrCodeDataUrl: string;
  routeSequence: number | null;
};

export type GenerateLabelsResult = {
  labels: LabelData[];
  totalCount: number;
  generatedAt: Date;
};
