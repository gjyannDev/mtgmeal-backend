import { DateSchema } from "@/shared/schema/common.schema";
import { z } from "zod";
import { DeliveryTaskStatus } from "./types/delivery-task.types";

const DeliveryWindowSchema = z.enum(["AM", "PM"]);

const TokenSchema = z
  .string()
  .min(1, "Token is required")
  .regex(
    /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/,
    "Token must be a valid JWT",
  );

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
    DeliveryTaskStatus.OnHold,
  ]),
  notes: z.string().max(500).optional(),
  holdReason: z.string().max(500).optional(),
  // proofOfDeliveryUrl is optional per-bag; attach it on the final bag scan
  // to associate proof with the completed task
  proofOfDeliveryUrl: z.string().url().optional(),
});

// ============ Type Exports ============
export type GenerateLabelsQuery = z.infer<typeof GenerateLabelsQuerySchema>;
export type TokenParams = z.infer<typeof TokenParamsSchema>;
export type UpdateStatusViaQrBody = z.infer<typeof UpdateStatusViaQrBodySchema>;
