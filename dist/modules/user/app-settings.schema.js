"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParamsDeliveryAreaIdSchema = exports.UpdateDeliveryAreaSchema = exports.CreateDeliveryAreaSchema = exports.UpdateBusinessInfoSchema = exports.UpdateBusinessHoursSchema = exports.UpdateSubscriptionSettingsSchema = exports.UpdateAppSettingsSchema = exports.CreateAppSettingsSchema = exports.SubscriptionSettingsSchema = exports.BusinessInfoSchema = exports.BusinessHoursSchema = void 0;
const zod_1 = __importDefault(require("zod"));
// Time Slot Schema
const TimeSlotSchema = zod_1.default.object({
    open: zod_1.default
        .string()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
    close: zod_1.default
        .string()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
});
// Day Hours Schema
const DayHoursSchema = zod_1.default.object({
    isOpen: zod_1.default.boolean(),
    slots: zod_1.default.array(TimeSlotSchema).default([]),
});
// Business Hours Schema
exports.BusinessHoursSchema = zod_1.default.object({
    monday: DayHoursSchema,
    tuesday: DayHoursSchema,
    wednesday: DayHoursSchema,
    thursday: DayHoursSchema,
    friday: DayHoursSchema,
    saturday: DayHoursSchema,
    sunday: DayHoursSchema,
});
// Business Info Schema
exports.BusinessInfoSchema = zod_1.default.object({
    businessName: zod_1.default.string().min(1, "Business name is required"),
    address: zod_1.default.string().min(1, "Address is required"),
    city: zod_1.default.string().min(1, "City is required"),
    state: zod_1.default.string().optional().default(""),
    postalCode: zod_1.default.string().min(1, "Postal code is required"),
    country: zod_1.default.string().min(1, "Country is required"),
    phoneNumber: zod_1.default.string().min(1, "Phone number is required"),
    email: zod_1.default.string().email("Invalid email address"),
    website: zod_1.default.string().url().optional().or(zod_1.default.literal("")),
    description: zod_1.default.string().optional().default(""),
});
// Subscription Settings Schema
exports.SubscriptionSettingsSchema = zod_1.default.object({
    maxActiveSubscriptionsPerWeek: zod_1.default
        .number()
        .int()
        .positive("Max subscriptions must be a positive number"),
    allowNewSubscriptions: zod_1.default.boolean(),
    subscriptionCutoffTime: zod_1.default
        .string()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
});
// Create App Settings Schema
exports.CreateAppSettingsSchema = zod_1.default.object({
    subscriptionSettings: exports.SubscriptionSettingsSchema.optional(),
    businessHours: exports.BusinessHoursSchema.optional(),
    businessInfo: exports.BusinessInfoSchema.optional(),
    isActive: zod_1.default.boolean().optional().default(true),
});
// Update App Settings Schema (all fields optional)
exports.UpdateAppSettingsSchema = zod_1.default.object({
    subscriptionSettings: exports.SubscriptionSettingsSchema.partial().optional(),
    businessHours: exports.BusinessHoursSchema.partial().optional(),
    businessInfo: exports.BusinessInfoSchema.partial().optional(),
    isActive: zod_1.default.boolean().optional(),
});
// Update Subscription Settings Schema
exports.UpdateSubscriptionSettingsSchema = exports.SubscriptionSettingsSchema.partial();
// Update Business Hours Schema
exports.UpdateBusinessHoursSchema = exports.BusinessHoursSchema.partial();
// Update Business Info Schema
exports.UpdateBusinessInfoSchema = exports.BusinessInfoSchema.partial();
// Delivery Area Schemas (enhanced for update)
exports.CreateDeliveryAreaSchema = zod_1.default.object({
    areaName: zod_1.default.string().min(1, "Area name is required"),
    deliveryFee: zod_1.default.number().min(0, "Delivery fee must be 0 or greater"),
});
exports.UpdateDeliveryAreaSchema = zod_1.default.object({
    areaName: zod_1.default.string().min(1, "Area name is required").optional(),
    deliveryFee: zod_1.default
        .number()
        .min(0, "Delivery fee must be 0 or greater")
        .optional(),
});
exports.ParamsDeliveryAreaIdSchema = zod_1.default.object({
    areaId: zod_1.default.string().min(1, "Area ID is required"),
});
