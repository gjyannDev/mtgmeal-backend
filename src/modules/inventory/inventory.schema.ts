import { Types } from "mongoose";
import z from "zod";
import { UnitEnum } from "./types/inventory.types";

export const ObjectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const ItemUnitScehma = z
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
    UnitEnum.Milimiter,
  ] as const)
  .refine((val) => Object.values(UnitEnum).includes(val), {
    message: "Unit must be a valid option",
  });

export const ParamsIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});

// Item Library Zod Schema
export const ItemSchema = z.object({
  sku: z
    .string()
    .min(1, { message: "SKU is required" })
    .transform((val) => val.toUpperCase().trim()),
  itemName: z
    .string()
    .min(1, { message: "Item name is required" })
    .transform((val) => val.trim()),
  unit: ItemUnitScehma,
  itemCategory: z.string().optional(),
  itemNotes: z.string().optional(),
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

// Meal Library Zod Schema
export const IngredientEntrySchema = z.object({
  ingredientId: z
    .string()
    .refine((val) => Types.ObjectId.isValid(val), {
      message: "Invalid ingredient ID",
    })
    .transform((val) => new Types.ObjectId(val)),
  ingredientName: z.string().min(1, "Ingredient name cannot be empty."),
  quantity: z.number().min(1, "Quantity is required."),
  unit: ItemUnitScehma,
});

export const NutritionalSchema = z.object({
  calories: z.number().default(0),
  protein: z.number().default(0),
  carbs: z.number().default(0),
  fats: z.number().default(0),
});

export const MealSchema = z.object({
  mealName: z.string().min(1, "Meal name is required."),
  mealCategory: z.string().optional(),
  nutritional: NutritionalSchema,
  ingredientEntry: z.array(IngredientEntrySchema),
});

export const CreateMealSchema = MealSchema;

export const UpdateMealSchema = CreateMealSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export type IngredientEntry = z.infer<typeof IngredientEntrySchema>;
export type Nutritional = z.infer<typeof NutritionalSchema>;
export type MealValueType = z.infer<typeof MealSchema>;
