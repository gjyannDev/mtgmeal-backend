"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymongoRefundListResponseSchema = exports.PaymongoRefundResponseSchema = exports.PaymongoRefundAttributesSchema = exports.CreateRefundSchema = exports.PaymongoCreateSessionPayload = exports.PaymongoCreateSessionAttributesSchema = exports.CreateSessionParamsSchema = exports.CreateSessionSchema = exports.MetaDataSchema = exports.CoordinatesSchema = exports.PaymentBillingSchema = exports.PaymentAddressSchema = exports.PaymentLineItemsSchema = exports.PaymentMethodTypeEnum = void 0;
const zod_1 = require("zod");
const RedirectUrlSchema = zod_1.z
    .string()
    .url("Invalid URL format")
    .refine((value) => {
    if (value.includes("localhost"))
        return true; // allow http locally
    return value.startsWith("https://");
}, {
    message: "Production URLs must start with https://",
});
exports.PaymentMethodTypeEnum = zod_1.z.enum([
    "gcash",
    "paymaya",
    "card",
    "qrph",
]);
exports.PaymentLineItemsSchema = zod_1.z.object({
    currency: zod_1.z.string(),
    amount: zod_1.z.number(),
    name: zod_1.z.string(),
    quantity: zod_1.z.number().int(),
    description: zod_1.z.string(),
});
exports.PaymentAddressSchema = zod_1.z.object({
    city: zod_1.z.string(),
    country: zod_1.z.string(),
    line1: zod_1.z.string(),
    line2: zod_1.z.string(),
    postal_code: zod_1.z.string(),
    state: zod_1.z.string(),
});
exports.PaymentBillingSchema = zod_1.z.object({
    address: exports.PaymentAddressSchema,
    email: zod_1.z.string().email("Invalid email address"),
    name: zod_1.z.string(),
    phone: zod_1.z.string().optional(),
});
exports.CoordinatesSchema = zod_1.z
    .object({
    latitude: zod_1.z.number(),
    longitude: zod_1.z.number(),
})
    .nullable()
    .optional();
exports.MetaDataSchema = zod_1.z.object({
    userId: zod_1.z.string().min(1, "User id Required"),
    mealPlanId: zod_1.z.string().min(1, "Meal plan id Required"),
    mealPlanName: zod_1.z.string().nonempty("Meal plan name required"),
    unitPrice: zod_1.z.number(),
    mealsPerDay: zod_1.z.number(),
    calories: zod_1.z.number(),
    quantity: zod_1.z.number().int().min(1, "Quantity must be at least 1"),
    days: zod_1.z.number().int().min(1, "Days is required"),
    deliveryWindow: zod_1.z.string().min(1, "Deliveyr window is required"),
    deliveryType: zod_1.z.string().min(1, "Deliveyr type is required"),
    label: zod_1.z.string().nonempty("Label is required"),
    startDate: zod_1.z.string().nonempty("Start date is required"),
    address: exports.PaymentAddressSchema,
    deliveryArea: zod_1.z.string().min(1, "Delivery area name is required"),
    addressId: zod_1.z.string().min(1, "Address id is required"),
    customerNotes: zod_1.z.string().optional().default(""),
    coordinates: exports.CoordinatesSchema,
});
exports.CreateSessionSchema = zod_1.z.object({
    billing: exports.PaymentBillingSchema,
    lineItems: zod_1.z
        .array(exports.PaymentLineItemsSchema)
        .nonempty("At least one line item is required"),
    metaData: exports.MetaDataSchema,
});
exports.CreateSessionParamsSchema = zod_1.z.object({
    billing: exports.PaymentBillingSchema,
    line_items: zod_1.z
        .array(exports.PaymentLineItemsSchema)
        .nonempty("At least one line item is required"),
    metadata: exports.MetaDataSchema,
    payment_method_types: zod_1.z
        .array(exports.PaymentMethodTypeEnum)
        .nonempty("At least one payment method is required"),
    send_email_receipt: zod_1.z.boolean().default(false),
    show_description: zod_1.z.boolean().default(true),
    show_line_items: zod_1.z.boolean().default(true),
    description: zod_1.z.string().nullable().optional(),
    cancel_url: RedirectUrlSchema,
    success_url: RedirectUrlSchema,
});
exports.PaymongoCreateSessionAttributesSchema = zod_1.z.object({
    data: zod_1.z.object({
        attributes: exports.CreateSessionParamsSchema,
    }),
});
//TODO: Extends this because it does not mathc on the returned data
exports.PaymongoCreateSessionPayload = zod_1.z.object({
    data: zod_1.z.object({
        id: zod_1.z.string(),
        type: zod_1.z.string(),
        attributes: exports.CreateSessionParamsSchema,
    }),
});
// Schema for creating a refund
exports.CreateRefundSchema = zod_1.z.object({
    paymentId: zod_1.z.string().min(1, "Payment ID is required"),
    amount: zod_1.z.number().int().positive().optional(),
    reason: zod_1.z
        .enum(["duplicate", "fraudulent", "requested_by_customer", "others"])
        .optional(),
    notes: zod_1.z.string().max(500).optional(),
    metadata: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
});
// Schema for Paymongo refund attributes (what we send to API)
exports.PaymongoRefundAttributesSchema = zod_1.z.object({
    data: zod_1.z.object({
        attributes: zod_1.z.object({
            payment_id: zod_1.z.string(),
            amount: zod_1.z.number().int().positive().optional(),
            reason: zod_1.z.string().optional(),
            notes: zod_1.z.string().optional(),
            metadata: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
        }),
    }),
});
// Schema for Paymongo refund response (what we get from API)
exports.PaymongoRefundResponseSchema = zod_1.z.object({
    data: zod_1.z.object({
        id: zod_1.z.string(),
        type: zod_1.z.literal("refund"),
        attributes: zod_1.z.object({
            amount: zod_1.z.number(),
            currency: zod_1.z.string(),
            livemode: zod_1.z.boolean(),
            notes: zod_1.z.string(),
            payment_id: zod_1.z.string(),
            payout_id: zod_1.z.string().nullable(),
            reason: zod_1.z.string(),
            status: zod_1.z.enum(["pending", "succeeded", "failed"]),
            created_at: zod_1.z.number(),
            updated_at: zod_1.z.number(),
        }),
    }),
});
// Schema for list refunds response
exports.PaymongoRefundListResponseSchema = zod_1.z.object({
    data: zod_1.z.array(exports.PaymongoRefundResponseSchema.shape.data),
});
