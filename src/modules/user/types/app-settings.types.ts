import mongoose, { Document, Model } from "mongoose";

// Business Hours Types
export interface ITimeSlot {
  open: string; // Format: "HH:mm" (e.g., "08:00")
  close: string; // Format: "HH:mm" (e.g., "17:00")
}

export interface IDayHours {
  isOpen: boolean;
  slots: ITimeSlot[];
}

export interface IBusinessHours {
  monday: IDayHours;
  tuesday: IDayHours;
  wednesday: IDayHours;
  thursday: IDayHours;
  friday: IDayHours;
  saturday: IDayHours;
  sunday: IDayHours;
}

// Business Info Types
export interface IBusinessInfo {
  businessName: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phoneNumber: string;
  email: string;
  website?: string;
  description?: string;
}

// Subscription Settings Types
export interface ISubscriptionSettings {
  maxActiveSubscriptionsPerWeek: number;
  allowNewSubscriptions: boolean;
  subscriptionCutoffTime: string; // Format: "HH:mm" (e.g., "03:00")
}

// App Settings Types
export interface IAppSettings {
  subscriptionSettings: ISubscriptionSettings;
  businessHours: IBusinessHours;
  businessInfo: IBusinessInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAppSettingsMethods {}

export interface IAppSettingsDocument
  extends IAppSettings, Document, IAppSettingsMethods {
  _id: mongoose.Types.ObjectId;
}

export interface IAppSettingsModel extends Model<
  IAppSettingsDocument,
  {},
  IAppSettingsMethods
> {}

// Input types for creating/updating
export type CreateAppSettingsInput = Omit<
  IAppSettings,
  "createdAt" | "updatedAt"
>;
export type UpdateAppSettingsInput = Partial<CreateAppSettingsInput>;
export type UpdateSubscriptionSettingsInput = Partial<ISubscriptionSettings>;
export type UpdateBusinessHoursInput = Partial<IBusinessHours>;
export type UpdateBusinessInfoInput = Partial<IBusinessInfo>;
