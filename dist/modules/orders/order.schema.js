"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllergyReportQuerySchema = exports.CancelOnHoldTaskSchema = exports.GetOnHoldOrdersQuerySchema = exports.GetDeliveredOrdersQuerySchema = exports.BulkUpdateOrderStatusByFilterSchema = exports.BulkUpdateOrderStatusSchema = exports.GetCancellationRequestsQuerySchema = exports.ProcessCancellationRequestSchema = exports.CreateCancellationRequestSchema = exports.CancellationRequestStatusEnum = exports.CancellationReasonEnum = exports.PaginatedDKVQuerySchema = void 0;
const common_schema_1 = require("../../shared/schema/common.schema");
const zod_1 = __importDefault(require("zod"));
const DKVFilterQuerySchema = zod_1.default.object({
    kitchenDate: zod_1.default.string().optional(),
    deliveryArea: zod_1.default.string().optional(),
    deliveryWindow: zod_1.default.string().optional(),
    customerNotes: zod_1.default.enum(["with_notes", "without_notes"]).optional(),
});
const DKVSortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default.enum(["createdAt", "customerName"]).default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedDKVQuerySchema = common_schema_1.PaginationQuerySchema.and(DKVFilterQuerySchema)
    .and(DKVSortQuerySchema)
    .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: Object.keys(filters).length ? filters : {},
        sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
        },
    };
});
// ============ Cancellation Request Schemas ============
exports.CancellationReasonEnum = zod_1.default.enum([
    "change_of_plans",
    "unsatisfied",
    "too_expensive",
    "found_better_option",
    "personal_reasons",
    "other",
]);
exports.CancellationRequestStatusEnum = zod_1.default.enum([
    "pending",
    "approved",
    "rejected",
]);
exports.CreateCancellationRequestSchema = zod_1.default.object({
    subscriptionId: zod_1.default.string().min(1, "Subscription ID is required"),
    reason: exports.CancellationReasonEnum,
    reasonDetails: zod_1.default.string().max(500).optional(),
});
exports.ProcessCancellationRequestSchema = zod_1.default.object({
    status: zod_1.default.enum(["approved", "rejected"]),
    adminNotes: zod_1.default.string().max(500).optional(),
});
exports.GetCancellationRequestsQuerySchema = common_schema_1.PaginationQuerySchema.extend({
    status: exports.CancellationRequestStatusEnum.optional(),
});
// ============ Bulk Order Status Schemas ============
const ObjectIdStringSchema = zod_1.default
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");
exports.BulkUpdateOrderStatusSchema = zod_1.default.object({
    orderIds: zod_1.default
        .array(ObjectIdStringSchema)
        .min(1, "At least one order is required"),
    orderStatus: zod_1.default.enum(["in_kitchen", "prepared"]),
});
exports.BulkUpdateOrderStatusByFilterSchema = zod_1.default.object({
    kitchenDate: zod_1.default.string().min(1, "Kitchen date is required"),
    deliveryArea: zod_1.default.string().optional(),
    deliveryWindow: zod_1.default.string().optional(),
    customerNotes: zod_1.default.enum(["with_notes", "without_notes"]).optional(),
    orderStatus: zod_1.default.enum(["in_kitchen", "prepared"]),
});
// ============ Delivered Orders Schemas ============
exports.GetDeliveredOrdersQuerySchema = common_schema_1.PaginationQuerySchema.extend({
    deliveryArea: zod_1.default.string().optional(),
    deliveryWindow: zod_1.default.string().optional(),
    startDate: zod_1.default.string().optional(),
    endDate: zod_1.default.string().optional(),
});
// ============ On-Hold Orders Schemas ============
exports.GetOnHoldOrdersQuerySchema = common_schema_1.PaginationQuerySchema.extend({
    deliveryArea: zod_1.default.string().optional(),
    deliveryWindow: zod_1.default.string().optional(),
});
exports.CancelOnHoldTaskSchema = zod_1.default.object({
    adminNotes: zod_1.default.string().max(500).optional(),
});
// ============ Allergy Report Schemas ============
exports.AllergyReportQuerySchema = zod_1.default.object({
    kitchenDate: zod_1.default.string().min(1, "Kitchen date is required"),
    deliveryArea: zod_1.default.string().optional(),
    deliveryWindow: zod_1.default.string().optional(),
});
