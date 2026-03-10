import mongoose, { Document, Model } from "mongoose";

// ============ Delivery Task Status Enum ============
export enum DeliveryTaskStatus {
  Pending = "pending",
  Assigned = "assigned",
  OutForDelivery = "out_for_delivery",
  Completed = "completed",
  Cancelled = "cancelled",
  OnHold = "on_hold",
}

// ============ Delivery Type Enum ============
export enum DeliveryType {
  Delivery = "delivery",
  Pickup = "pickup",
}

// ============ Coordinates Interface ============
export type CoordinatesAccuracy =
  | "rooftop"
  | "street"
  | "city"
  | "none"
  | "manual";

export interface ICoordinates {
  latitude: number | null;
  longitude: number | null;
  accuracy?: CoordinatesAccuracy; // rooftop = exact, street = nearby, city = city center only, manual = user pinned
}

// ============ Rider Location Tracking Interface ============
export interface IRiderLocation {
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number; // GPS accuracy in meters
  speed?: number; // Speed in m/s
  heading?: number; // Heading in degrees
}

// ============ Delivery Task Interface ============
export interface IDeliveryTask {
  orderIds: mongoose.Types.ObjectId[];
  addressId: mongoose.Types.ObjectId | string;
  userId: mongoose.Types.ObjectId;
  deliveryArea: string;
  deliveryWindow: string;
  deliveryDate: string;
  assignedRiderId: mongoose.Types.ObjectId | null;
  taskStatus: DeliveryTaskStatus;
  notes: string;
  mealPlanName: string;
  mealsPerDay: number;
  calories: number;
  completedAt: Date | null;
  proofOfDeliveryUrl: string | null;
  coordinates: ICoordinates;
  routeSequence: number | null;
  holdReason?: string;
  originalDeliveryDate?: string;
}

export interface IDeliveryTaskMethods {}

export interface IDeliveryTaskDocument
  extends IDeliveryTask, Document, IDeliveryTaskMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDeliveryTaskModel extends Model<
  IDeliveryTaskDocument,
  {},
  IDeliveryTaskMethods
> {}

// ============ Rider Profile Interface ============
export interface IRiderProfile {
  userId: mongoose.Types.ObjectId;
  deliveryAreas: string[];
  availableWindows: string[];
  vehicleType: string;
  vehiclePlateNumber: string;
  isActive: boolean;
  phoneNumber: string;
  riderName: string;
  // GPS Tracking Fields
  isOnline: boolean;
  currentLocation: IRiderLocation | null;
  lastLocationUpdate: Date | null;
  trackingStartedAt: Date | null;
}

export interface IRiderProfileMethods {}

export interface IRiderProfileDocument
  extends IRiderProfile, Document, IRiderProfileMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRiderProfileModel extends Model<
  IRiderProfileDocument,
  {},
  IRiderProfileMethods
> {}

// ============ Service Params Types ============
export type CreateDeliveryTaskParams = {
  orderIds: string[];
  deliveryArea: string;
  deliveryWindow: string;
  deliveryDate: string;
};

export type AssignRiderParams = {
  taskId: string;
  riderId: string;
};

export type UpdateTaskStatusParams = {
  taskId: string;
  status: DeliveryTaskStatus;
};

export type GetUnassignedOrdersParams = {
  deliveryArea?: string;
  deliveryWindow?: string;
  deliveryDate: string;
  pageIndex: number;
  pageSize: number;
};

export type GetDeliveryTasksParams = {
  deliveryArea?: string;
  deliveryWindow?: string;
  deliveryDate: string;
  taskStatus?: DeliveryTaskStatus;
  assignedRiderId?: string;
  pageIndex: number;
  pageSize: number;
};

export type GroupedOrderKey = {
  userId: string;
  addressId: string;
  deliveryWindow: string;
  deliveryDate: string;
  deliveryArea: string;
};

export type GroupedOrderData = {
  key: GroupedOrderKey;
  orderIds: mongoose.Types.ObjectId[];
  orderCount: number;
  totalAmount: number;
  customerName: string;
  addressLine1: string;
  city: string;
};

export type UnassignedDeliveryOrdersParams = {
  deliveryDate: string;
  deliveryArea?: string;
  deliveryWindow?: string;
  pageIndex: number;
  pageSize: number;
};

export type RiderFilterTypeParams = {
  deliveryArea?: string;
  deliveryWindow?: string;
  isActive?: boolean;
};

export type AssignRiderToTaskParams = {
  taskId: string;
  riderId: string;
  skipValidation?: boolean;
};

export type AssignRiderToMultipleTaskParams = {
  taskIds: string[];
  riderId: string;
  skipValidation?: boolean;
};

export type CreateDeliveryTasksFromGroupingParams = {
  deliveryDate: string;
  deliveryArea?: string;
  deliveryWindow?: string;
  riderId?: string;
};

// ============ GPS Tracking Params Types ============
export type UpdateRiderLocationParams = {
  riderId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
};

export type StartShiftParams = {
  riderId: string;
};

export type EndShiftParams = {
  riderId: string;
};

export type GetOnlineRidersParams = {
  deliveryArea?: string;
};
