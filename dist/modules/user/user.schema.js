"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryAreaSchema = exports.UpdateAddressSchema = exports.CreateAddressSchema = exports.AddressSchema = exports.CoordinatesSchema = exports.signUpSchema = exports.signInSchema = exports.ObjectIdString = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const zod_1 = __importDefault(require("zod"));
const user_types_1 = require("./types/user.types");
const auth_schemas_1 = require("../../modules/auth/auth.schemas");
exports.ObjectIdString = zod_1.default
    .string()
    .refine((val) => mongoose_1.default.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
});
exports.signInSchema = zod_1.default.object({
    email: auth_schemas_1.emailSchema,
    password: auth_schemas_1.passwordSchema,
    role: zod_1.default.enum(user_types_1.UserRole).default(user_types_1.UserRole.Customer),
    userAgent: zod_1.default.string().optional(),
});
exports.signUpSchema = exports.signInSchema
    .extend({
    confirmPassword: auth_schemas_1.passwordSchema,
})
    .refine((data) => data.password === data.confirmPassword, {
    message: "Password do not match",
    path: ["confirmPassword"],
});
//Address Schema
exports.CoordinatesSchema = zod_1.default.object({
    latitude: zod_1.default.number().min(-90).max(90),
    longitude: zod_1.default.number().min(-180).max(180),
    accuracy: zod_1.default.enum(["rooftop", "street", "city", "none", "manual"]).optional(),
});
exports.AddressSchema = zod_1.default.object({
    userId: zod_1.default.instanceof(mongoose_1.default.Types.ObjectId).optional(),
    fullName: zod_1.default.string().min(1, "Name is required"),
    line1: zod_1.default.string().nonempty({ message: "Line1 is required" }),
    line2: zod_1.default.string().optional(),
    city: zod_1.default.string().nonempty({ message: "City is required" }),
    state: zod_1.default.string().optional(),
    postalCode: zod_1.default.string().nonempty({ message: "Postal code is required" }),
    country: zod_1.default.string().nonempty({ message: "Country is required" }),
    phone: zod_1.default.string().optional(),
    isDefault: zod_1.default.boolean().optional().default(false),
    email: zod_1.default.string().email({ message: "Invalid email address" }),
    // Manual coordinates from map picker (optional)
    coordinates: exports.CoordinatesSchema.optional().nullable(),
});
exports.CreateAddressSchema = exports.AddressSchema;
exports.UpdateAddressSchema = exports.CreateAddressSchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
//Delivery Area Schema
exports.DeliveryAreaSchema = zod_1.default.object({
    areaName: zod_1.default.string().nonempty().min(1, "Area name is required."),
    deliveryFee: zod_1.default.number().min(1, "Delivery fee is required."),
});
