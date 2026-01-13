// Order Zod Schema

import { PaginationQuerySchema } from "@/shared/schema/common.schema";
import z from "zod";

const DKVFilterQuerySchema = z.object({
  kitchenDate: z.string().optional(),
  deliveryArea: z.string().optional(),
  deliveryWindow: z.string().optional(),
});

const DKVSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "sku", "itemName"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedDKVQuerySchema = PaginationQuerySchema.and(
  DKVFilterQuerySchema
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
