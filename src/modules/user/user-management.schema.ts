import { z } from "zod";
import { UserRole } from "./types/user.types";
import { passwordSchema } from "@/modules/auth/auth.schemas";

// Base user schema for creation
export const CreateUserBaseSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.nativeEnum(UserRole),
});

// Admin/Kitchen profile schema
export const AdminProfileSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phoneNumber: z.string().optional().default(""),
});

// Rider profile schema
export const RiderProfileSchema = z.object({
  riderName: z.string().min(1, "Rider name is required"),
  phoneNumber: z.string().min(1, "Phone number is required"),
  deliveryAreas: z
    .array(z.string())
    .min(1, "At least one delivery area is required"),
  availableWindows: z
    .array(z.string())
    .min(1, "At least one available window is required"),
  vehicleType: z.string().optional().default(""),
  vehiclePlateNumber: z.string().optional().default(""),
});

// Combined schemas for creating users with profiles
export const CreateAdminUserSchema = CreateUserBaseSchema.extend({
  role: z.literal(UserRole.Admin),
  profile: AdminProfileSchema,
});

export const CreateKitchenUserSchema = CreateUserBaseSchema.extend({
  role: z.literal(UserRole.Kitchen),
  profile: AdminProfileSchema,
});

export const CreateRiderUserSchema = CreateUserBaseSchema.extend({
  role: z.literal(UserRole.Rider),
  profile: RiderProfileSchema,
});

// Union schema for all user types
export const CreateStaffUserSchema = z.discriminatedUnion("role", [
  CreateAdminUserSchema,
  CreateKitchenUserSchema,
  CreateRiderUserSchema,
]);

// Update schemas
export const UpdateAdminProfileSchema = AdminProfileSchema.partial();
export const UpdateRiderProfileSchema = RiderProfileSchema.partial();

export const UpdateAdminUserSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  password: passwordSchema,
  profile: UpdateAdminProfileSchema.optional(),
});

export const UpdateRiderUserSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  password: passwordSchema,
  profile: UpdateRiderProfileSchema.optional(),
});

// Query schema for getting users
export const GetStaffUsersQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});
