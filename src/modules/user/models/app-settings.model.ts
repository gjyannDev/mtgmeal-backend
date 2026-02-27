import mongoose from "mongoose";
import {
  IAppSettingsDocument,
  IAppSettingsModel,
  IBusinessHours,
  IBusinessInfo,
  IDayHours,
  ISubscriptionSettings,
} from "../types/app-settings.types";

const timeSlotSchema = new mongoose.Schema(
  {
    open: { type: String, required: true },
    close: { type: String, required: true },
  },
  { _id: false },
);

const dayHoursSchema = new mongoose.Schema<IDayHours>(
  {
    isOpen: { type: Boolean, default: false },
    slots: { type: [timeSlotSchema], default: [] },
  },
  { _id: false },
);

const businessHoursSchema = new mongoose.Schema<IBusinessHours>(
  {
    monday: { type: dayHoursSchema, required: true },
    tuesday: { type: dayHoursSchema, required: true },
    wednesday: { type: dayHoursSchema, required: true },
    thursday: { type: dayHoursSchema, required: true },
    friday: { type: dayHoursSchema, required: true },
    saturday: { type: dayHoursSchema, required: true },
    sunday: { type: dayHoursSchema, required: true },
  },
  { _id: false },
);

const businessInfoSchema = new mongoose.Schema<IBusinessInfo>(
  {
    businessName: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, default: "" },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    email: { type: String, required: true },
    website: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { _id: false },
);

const subscriptionSettingsSchema = new mongoose.Schema<ISubscriptionSettings>(
  {
    maxActiveSubscriptionsPerWeek: {
      type: Number,
      required: true,
      default: 500,
    },
    allowNewSubscriptions: { type: Boolean, default: true },
    subscriptionCutoffTime: { type: String, default: "03:00" },
  },
  { _id: false },
);

const appSettingsSchema = new mongoose.Schema<
  IAppSettingsDocument,
  IAppSettingsModel
>(
  {
    subscriptionSettings: {
      type: subscriptionSettingsSchema,
      required: true,
      default: {
        maxActiveSubscriptionsPerWeek: 500,
        allowNewSubscriptions: true,
        subscriptionCutoffTime: "03:00",
      },
    },
    businessHours: {
      type: businessHoursSchema,
      required: true,
      default: {
        monday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
        tuesday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
        wednesday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
        thursday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
        friday: { isOpen: true, slots: [{ open: "08:00", close: "17:00" }] },
        saturday: { isOpen: false, slots: [] },
        sunday: { isOpen: false, slots: [] },
      },
    },
    businessInfo: {
      type: businessInfoSchema,
      required: true,
      default: {
        businessName: "MTG Meal",
        address: "",
        city: "",
        state: "",
        postalCode: "",
        country: "Philippines",
        phoneNumber: "",
        email: "",
        website: "",
        description: "",
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const AppSettings = mongoose.model<IAppSettingsDocument, IAppSettingsModel>(
  "AppSettings",
  appSettingsSchema,
);

export default AppSettings;
