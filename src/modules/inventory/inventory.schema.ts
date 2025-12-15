import z from "zod";
import { UnitEnum } from "./types/inventory.types";

export const ItemSchema = z.object({
  sku: z
    .string()
    .min(1, { message: "SKU is required" })
    .transform((val) => val.toUpperCase().trim()),
  itemName: z
    .string()
    .min(1, { message: "Item name is required" })
    .transform((val) => val.trim()),
  unit: z
    .enum([
      UnitEnum.Kilogram,
      UnitEnum.Gram,
      UnitEnum.Piece,
      UnitEnum.Pieces,
      UnitEnum.Miligram,
      UnitEnum.Pound,
      UnitEnum.Ounce,
      UnitEnum.Liter,
      UnitEnum.Gallon,
    ] as const)
    .refine((val) => Object.values(UnitEnum).includes(val), {
      message: "Unit must be a valid option",
    }),
  itemCategory: z.string().optional(),
  currentStock: z.number().refine((val) => !isNaN(val), {
    message: "Current stock must be a number",
  }),
  reorderLevel: z.number().optional(),
  unitCost: z.number().optional(),
});

export type ItemValueType = z.infer<typeof ItemSchema>;

export const CreateItemSchema = ItemSchema;

export const UpdateItemSchema = CreateItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export const UpdateItemParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
