"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetStaffUsersQuerySchema = exports.UpdateRiderUserSchema = exports.UpdateAdminUserSchema = exports.UpdateRiderProfileSchema = exports.UpdateAdminProfileSchema = exports.CreateStaffUserSchema = exports.CreateRiderUserSchema = exports.CreateKitchenUserSchema = exports.CreateAdminUserSchema = exports.RiderProfileSchema = exports.AdminProfileSchema = exports.CreateUserBaseSchema = void 0;
const zod_1 = require("zod");
const user_types_1 = require("./types/user.types");
const auth_schemas_1 = require("../../modules/auth/auth.schemas");
// Base user schema for creation
exports.CreateUserBaseSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email address"),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters"),
    role: zod_1.z.nativeEnum(user_types_1.UserRole),
});
// Admin/Kitchen profile schema
exports.AdminProfileSchema = zod_1.z.object({
    fullName: zod_1.z.string().min(1, "Full name is required"),
    phoneNumber: zod_1.z.string().optional().default(""),
});
// Rider profile schema
exports.RiderProfileSchema = zod_1.z.object({
    riderName: zod_1.z.string().min(1, "Rider name is required"),
    phoneNumber: zod_1.z.string().min(1, "Phone number is required"),
    deliveryAreas: zod_1.z
        .array(zod_1.z.string())
        .min(1, "At least one delivery area is required"),
    availableWindows: zod_1.z
        .array(zod_1.z.string())
        .min(1, "At least one available window is required"),
    vehicleType: zod_1.z.string().optional().default(""),
    vehiclePlateNumber: zod_1.z.string().optional().default(""),
});
// Combined schemas for creating users with profiles
exports.CreateAdminUserSchema = exports.CreateUserBaseSchema.extend({
    role: zod_1.z.literal(user_types_1.UserRole.Admin),
    profile: exports.AdminProfileSchema,
});
exports.CreateKitchenUserSchema = exports.CreateUserBaseSchema.extend({
    role: zod_1.z.literal(user_types_1.UserRole.Kitchen),
    profile: exports.AdminProfileSchema,
});
exports.CreateRiderUserSchema = exports.CreateUserBaseSchema.extend({
    role: zod_1.z.literal(user_types_1.UserRole.Rider),
    profile: exports.RiderProfileSchema,
});
// Union schema for all user types
exports.CreateStaffUserSchema = zod_1.z.discriminatedUnion("role", [
    exports.CreateAdminUserSchema,
    exports.CreateKitchenUserSchema,
    exports.CreateRiderUserSchema,
]);
// Update schemas
exports.UpdateAdminProfileSchema = exports.AdminProfileSchema.partial();
exports.UpdateRiderProfileSchema = exports.RiderProfileSchema.partial();
exports.UpdateAdminUserSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email address").optional(),
    password: auth_schemas_1.passwordSchema,
    profile: exports.UpdateAdminProfileSchema.optional(),
});
exports.UpdateRiderUserSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email address").optional(),
    password: auth_schemas_1.passwordSchema,
    profile: exports.UpdateRiderProfileSchema.optional(),
});
// Query schema for getting users
exports.GetStaffUsersQuerySchema = zod_1.z.object({
    role: zod_1.z.nativeEnum(user_types_1.UserRole).optional(),
    isActive: zod_1.z.coerce.boolean().optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(10),
});
