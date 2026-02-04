import mongoose from "mongoose";
import z from "zod";
import { UserRole } from "./types/user.types";
import { emailSchema, passwordSchema } from "@/modules/auth/auth.schemas";

export const ObjectIdString = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(UserRole).default(UserRole.Customer),
  userAgent: z.string().optional(),
});

export const signUpSchema = signInSchema
  .extend({
    confirmPassword: passwordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password do not match",
    path: ["confirmPassword"],
  });

//Address Schema
export const CoordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.enum(["rooftop", "street", "city", "none", "manual"]).optional(),
});

export const AddressSchema = z.object({
  userId: z.instanceof(mongoose.Types.ObjectId).optional(),
  fullName: z.string().min(1, "Name is required"),
  line1: z.string().nonempty({ message: "Line1 is required" }),
  line2: z.string().optional(),
  city: z.string().nonempty({ message: "City is required" }),
  state: z.string().optional(),
  postalCode: z.string().nonempty({ message: "Postal code is required" }),
  country: z.string().nonempty({ message: "Country is required" }),
  phone: z.string().optional(),
  isDefault: z.boolean().optional().default(false),
  email: z.string().email({ message: "Invalid email address" }),
  // Manual coordinates from map picker (optional)
  coordinates: CoordinatesSchema.optional().nullable(),
});

export const CreateAddressSchema = AddressSchema;

export const UpdateAddressSchema = CreateAddressSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" },
);

//Delivery Area Schema
export const DeliveryAreaSchema = z.object({
  areaName: z.string().nonempty().min(1, "Area name is required."),
  deliveryFee: z.number().min(1, "Delivery fee is required."),
});

export type AddressValueType = z.infer<typeof AddressSchema>;
export type DeliveryAreaValueType = z.infer<typeof DeliveryAreaSchema>;
