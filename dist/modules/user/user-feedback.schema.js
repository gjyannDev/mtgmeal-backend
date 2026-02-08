"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetAllCustomerFeedbackQuerySchema = exports.UpdateCustomerFeedbackSchema = exports.CreateCustomerFeedbackSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const customer_feedback_types_1 = require("./types/customer-feedback.types");
exports.CreateCustomerFeedbackSchema = zod_1.default.object({
    userId: zod_1.default
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID")
        .optional(),
    customerName: zod_1.default.string().min(1, "Customer name is required"),
    email: zod_1.default.string().email("Invalid email address"),
    category: zod_1.default.nativeEnum(customer_feedback_types_1.FeedbackCategory),
    message: zod_1.default.string().min(10, "Message must be at least 10 characters"),
});
exports.UpdateCustomerFeedbackSchema = zod_1.default.object({
    status: zod_1.default.nativeEnum(customer_feedback_types_1.FeedbackStatus),
});
exports.GetAllCustomerFeedbackQuerySchema = zod_1.default.object({
    status: zod_1.default.nativeEnum(customer_feedback_types_1.FeedbackStatus).optional(),
    category: zod_1.default.nativeEnum(customer_feedback_types_1.FeedbackCategory).optional(),
    pageIndex: zod_1.default.coerce.number().min(0).default(0),
    pageSize: zod_1.default.coerce.number().min(1).max(100).default(10),
});
