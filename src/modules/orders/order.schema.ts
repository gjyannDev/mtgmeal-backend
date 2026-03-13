import { PaginationQuerySchema } from "@/shared/schema/common.schema";
import z from "zod";

const DKVFilterQuerySchema = z.object({
  kitchenDate: z.string().optional(),
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
  customerNotes: z.enum(["with_notes", "without_notes"]).optional(),
});

const DKVSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "customerName"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedDKVQuerySchema = PaginationQuerySchema.and(
  DKVFilterQuerySchema,
)
  .and(DKVSortQuerySchema)
  .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;

    return {
      pageIndex,
      pageSize,
      filter: Object.keys(filters).length ? filters : {},
      sort: {
        [sortBy]: sortOrder === "asc" ? 1 : -1,
      } as Record<string, 1 | -1>,
    };
  });

// ============ Cancellation Request Schemas ============
export const CancellationReasonEnum = z.enum([
  "change_of_plans",
  "unsatisfied",
  "too_expensive",
  "found_better_option",
  "personal_reasons",
  "other",
]);

export const CancellationRequestStatusEnum = z.enum([
  "pending",
  "approved",
  "rejected",
]);

export const CreateCancellationRequestSchema = z.object({
  subscriptionId: z.string().min(1, "Subscription ID is required"),
  reason: CancellationReasonEnum,
  reasonDetails: z.string().max(500).optional(),
});

export const ProcessCancellationRequestSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  adminNotes: z.string().max(500).optional(),
});

export const GetCancellationRequestsQuerySchema = PaginationQuerySchema.extend({
  status: CancellationRequestStatusEnum.optional(),
});

// ============ Bulk Order Status Schemas ============
const ObjectIdStringSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const BulkUpdateOrderStatusSchema = z.object({
  orderIds: z
    .array(ObjectIdStringSchema)
    .min(1, "At least one order is required"),
  orderStatus: z.enum(["in_kitchen", "prepared"]),
});

export const BulkUpdateOrderStatusByFilterSchema = z.object({
  kitchenDate: z.string().min(1, "Kitchen date is required"),
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
  customerNotes: z.enum(["with_notes", "without_notes"]).optional(),
  orderStatus: z.enum(["in_kitchen", "prepared"]),
});

// ============ Delivered Orders Schemas ============
export const GetDeliveredOrdersQuerySchema = PaginationQuerySchema.extend({
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

// ============ On-Hold Orders Schemas ============
export const GetOnHoldOrdersQuerySchema = PaginationQuerySchema.extend({
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
});

export const CancelOnHoldTaskSchema = z.object({
  adminNotes: z.string().max(500).optional(),
});

// ============ Allergy Report Schemas ============
export const AllergyReportQuerySchema = z.object({
  kitchenDate: z.string().min(1, "Kitchen date is required"),
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
});
