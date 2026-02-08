"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateStatusViaQrBodySchema = exports.TokenParamsSchema = exports.GenerateLabelsQuerySchema = void 0;
const common_schema_1 = require("../../shared/schema/common.schema");
const zod_1 = require("zod");
const delivery_task_types_1 = require("./types/delivery-task.types");
const DeliveryWindowSchema = zod_1.z.enum(["AM", "PM"]);
const TokenSchema = zod_1.z
    .string()
    .min(1, "Token is required")
    .regex(/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/, "Token must be a valid JWT");
// ============ Query Schemas ============
exports.GenerateLabelsQuerySchema = zod_1.z.object({
    deliveryDate: common_schema_1.DateSchema,
    deliveryWindow: DeliveryWindowSchema.optional(),
    deliveryArea: zod_1.z.string().optional(),
});
// ============ Params Schemas ============
exports.TokenParamsSchema = zod_1.z.object({
    token: TokenSchema,
});
// ============ Body Schemas ============
exports.UpdateStatusViaQrBodySchema = zod_1.z
    .object({
    status: zod_1.z.enum([
        delivery_task_types_1.DeliveryTaskStatus.OutForDelivery,
        delivery_task_types_1.DeliveryTaskStatus.Completed,
        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
    ]),
    notes: zod_1.z.string().max(500).optional(),
    proofOfDeliveryUrl: zod_1.z.string().url().optional(),
})
    .refine((data) => {
    // proofOfDeliveryUrl is required when status is completed
    if (data.status === delivery_task_types_1.DeliveryTaskStatus.Completed) {
        return !!data.proofOfDeliveryUrl;
    }
    return true;
}, {
    message: "Proof of delivery photo is required when completing a delivery",
    path: ["proofOfDeliveryUrl"],
});
