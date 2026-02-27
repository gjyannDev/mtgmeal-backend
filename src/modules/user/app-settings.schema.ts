import z from "zod";

// Time Slot Schema
const TimeSlotSchema = z.object({
  open: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
  close: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
});

// Day Hours Schema
const DayHoursSchema = z.object({
  isOpen: z.boolean(),
  slots: z.array(TimeSlotSchema).default([]),
});

// Business Hours Schema
export const BusinessHoursSchema = z.object({
  monday: DayHoursSchema,
  tuesday: DayHoursSchema,
  wednesday: DayHoursSchema,
  thursday: DayHoursSchema,
  friday: DayHoursSchema,
  saturday: DayHoursSchema,
  sunday: DayHoursSchema,
});

// Business Info Schema
export const BusinessInfoSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().optional().default(""),
  postalCode: z.string().min(1, "Postal code is required"),
  country: z.string().min(1, "Country is required"),
  phoneNumber: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email address"),
  website: z.string().url().optional().or(z.literal("")),
  description: z.string().optional().default(""),
});

// Subscription Settings Schema
export const SubscriptionSettingsSchema = z.object({
  maxActiveSubscriptionsPerWeek: z
    .number()
    .int()
    .positive("Max subscriptions must be a positive number"),
  allowNewSubscriptions: z.boolean(),
  subscriptionCutoffTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format. Use HH:mm"),
});

// Create App Settings Schema
export const CreateAppSettingsSchema = z.object({
  subscriptionSettings: SubscriptionSettingsSchema.optional(),
  businessHours: BusinessHoursSchema.optional(),
  businessInfo: BusinessInfoSchema.optional(),
  isActive: z.boolean().optional().default(true),
});

// Update App Settings Schema (all fields optional)
export const UpdateAppSettingsSchema = z.object({
  subscriptionSettings: SubscriptionSettingsSchema.partial().optional(),
  businessHours: BusinessHoursSchema.partial().optional(),
  businessInfo: BusinessInfoSchema.partial().optional(),
  isActive: z.boolean().optional(),
});

// Update Subscription Settings Schema
export const UpdateSubscriptionSettingsSchema =
  SubscriptionSettingsSchema.partial();

// Update Business Hours Schema
export const UpdateBusinessHoursSchema = BusinessHoursSchema.partial();

// Update Business Info Schema
export const UpdateBusinessInfoSchema = BusinessInfoSchema.partial();

// Delivery Area Schemas (enhanced for update)
export const CreateDeliveryAreaSchema = z.object({
  areaName: z.string().min(1, "Area name is required"),
  deliveryFee: z.number().min(0, "Delivery fee must be 0 or greater"),
});

export const UpdateDeliveryAreaSchema = z.object({
  areaName: z.string().min(1, "Area name is required").optional(),
  deliveryFee: z
    .number()
    .min(0, "Delivery fee must be 0 or greater")
    .optional(),
});

export const ParamsDeliveryAreaIdSchema = z.object({
  areaId: z.string().min(1, "Area ID is required"),
});

// Types
export type TimeSlotValue = z.infer<typeof TimeSlotSchema>;
export type DayHoursValue = z.infer<typeof DayHoursSchema>;
export type BusinessHoursValue = z.infer<typeof BusinessHoursSchema>;
export type BusinessInfoValue = z.infer<typeof BusinessInfoSchema>;
export type SubscriptionSettingsValue = z.infer<
  typeof SubscriptionSettingsSchema
>;
export type CreateAppSettingsValue = z.infer<typeof CreateAppSettingsSchema>;
export type UpdateAppSettingsValue = z.infer<typeof UpdateAppSettingsSchema>;
export type UpdateSubscriptionSettingsValue = z.infer<
  typeof UpdateSubscriptionSettingsSchema
>;
export type UpdateBusinessHoursValue = z.infer<
  typeof UpdateBusinessHoursSchema
>;
export type UpdateBusinessInfoValue = z.infer<typeof UpdateBusinessInfoSchema>;
export type CreateDeliveryAreaValue = z.infer<typeof CreateDeliveryAreaSchema>;
export type UpdateDeliveryAreaValue = z.infer<typeof UpdateDeliveryAreaSchema>;
