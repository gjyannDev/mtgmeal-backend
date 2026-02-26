"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaginationQuerySchema = exports.ParamsRequestIdSchema = exports.ParamsTaskIdSchema = exports.QueryAddressIdSchema = exports.ParamsAddressIdSchema = exports.ParamsSubscriptionIdSchema = exports.ParamsUserIdSchema = exports.ParamsIdSchema = exports.DateSchema = exports.ObjectIdSchema = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = __importDefault(require("zod"));
exports.ObjectIdSchema = zod_1.default
    .string()
    .refine((val) => mongoose_1.Types.ObjectId.isValid(val), {
    message: "Invalid ID",
})
    .transform((val) => new mongoose_1.Types.ObjectId(val));
exports.DateSchema = zod_1.default
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .refine((d) => !Number.isNaN(Date.parse(d)), "Invalid calendar date");
exports.ParamsIdSchema = zod_1.default.object({
    id: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.ParamsUserIdSchema = zod_1.default.object({
    userId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.ParamsSubscriptionIdSchema = zod_1.default.object({
    subscriptionId: zod_1.default
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.ParamsAddressIdSchema = zod_1.default.object({
    addressId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.QueryAddressIdSchema = zod_1.default.object({
    addressId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.ParamsTaskIdSchema = zod_1.default.object({
    taskId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.ParamsRequestIdSchema = zod_1.default.object({
    requestId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
exports.PaginationQuerySchema = zod_1.default.object({
    pageIndex: zod_1.default.coerce.number().int().min(0).default(0),
    pageSize: zod_1.default.coerce.number().int().min(1).max(100).default(10),
});
