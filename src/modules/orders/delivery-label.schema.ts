import { DateSchema } from "@/shared/schema/common.schema";
import { z } from "zod";
import { DeliveryTaskStatus } from "./types/delivery-task.types";

const DeliveryWindowSchema = z.enum(["AM", "PM"]);

const TokenSchema = z
  .string()
  .length(64, "Token must be 64 characters")
  .regex(/^[0-9a-f]+$/, "Token must be a valid hex string");

// ============ Query Schemas ============
export const GenerateLabelsQuerySchema = z.object({
  deliveryDate: DateSchema,
  deliveryWindow: DeliveryWindowSchema.optional(),
  deliveryArea: z.string().optional(),
});

// ============ Params Schemas ============
export const TokenParamsSchema = z.object({
  token: TokenSchema,
});

// ============ Body Schemas ============
export const UpdateStatusViaQrBodySchema = z.object({
  status: z.enum([
    DeliveryTaskStatus.OutForDelivery,
    DeliveryTaskStatus.Completed,
    DeliveryTaskStatus.Cancelled,
  ]),
  notes: z.string().max(500).optional(),
});

// ============ Type Exports ============
export type GenerateLabelsQuery = z.infer<typeof GenerateLabelsQuerySchema>;
export type TokenParams = z.infer<typeof TokenParamsSchema>;
export type UpdateStatusViaQrBody = z.infer<typeof UpdateStatusViaQrBodySchema>;
