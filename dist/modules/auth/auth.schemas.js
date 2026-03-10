"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCustomerAccountSchema = exports.verifyOTPSchema = exports.VerifyEmailParamsSchema = exports.sendEmailRequestSchema = exports.resetPasswordSelfServiceSchema = exports.resetPasswordByIdSchema = exports.resetPasswordSchema = exports.signInSchema = exports.passwordSchema = exports.emailSchema = exports.verificationCodeSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.verificationCodeSchema = zod_1.default.string().min(1).max(24);
exports.emailSchema = zod_1.default
    .string()
    .trim()
    .min(1, "Email is required")
    .max(55, "Email is too long")
    .refine((val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: "Invalid email address",
})
    .transform((v) => v.toLowerCase());
exports.passwordSchema = zod_1.default
    .string()
    .min(8, "Password must be atleast 8 characters")
    .max(55, "Password is too long")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/, "Must include upper, lower, number, and symbol");
exports.signInSchema = zod_1.default
    .object({
    email: exports.emailSchema,
    password: exports.passwordSchema,
})
    .strict();
exports.resetPasswordSchema = zod_1.default.object({
    email: exports.emailSchema,
    code: zod_1.default
        .string()
        .length(6, "Code must be 6 digits")
        .regex(/^\d{6}$/, "Code must be numeric"),
    password: exports.passwordSchema,
});
exports.resetPasswordByIdSchema = zod_1.default.object({
    password: exports.passwordSchema,
});
exports.resetPasswordSelfServiceSchema = zod_1.default.object({
    currentPassword: exports.passwordSchema,
    newPassword: exports.passwordSchema,
});
exports.sendEmailRequestSchema = zod_1.default.object({
    email: exports.emailSchema,
});
exports.VerifyEmailParamsSchema = zod_1.default.object({
    code: exports.verificationCodeSchema,
});
exports.verifyOTPSchema = zod_1.default.object({
    email: exports.emailSchema,
    code: zod_1.default
        .string()
        .length(6, "Code must be 6 digits")
        .regex(/^\d{6}$/, "Code must be numeric"),
});
exports.deleteCustomerAccountSchema = zod_1.default.object({
    password: zod_1.default.string().min(1, "Password is required"),
});
