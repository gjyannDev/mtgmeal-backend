import { Types } from "mongoose";
import z from "zod";
import { UnitEnum } from "./types/inventory.types";

export const ObjectIdSchema = z
  .string()
  .refine((val) => Types.ObjectId.isValid(val), {
    message: "Invalid ID",
  })
  .transform((val) => new Types.ObjectId(val));

export const ItemUnitSchema = z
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

const PaginationQuerySchema = z.object({
  pageIndex: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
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
  unit: ItemUnitSchema,
  itemCategory: z.string().optional(),
  itemNotes: z.string().optional(),
  currentStock: z.number().refine((val) => !isNaN(val), {
    message: "Current stock must be a number",
  }),
  reorderLevel: z.number().optional(),
  unitCost: z
    .number()
    .nonnegative("Purchast cost cannot be negative.")
    .optional(),
});

export type ItemValueType = z.infer<typeof ItemSchema>;

export const CreateItemSchema = ItemSchema;

export const UpdateItemSchema = CreateItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

const ItemFilterQuerySchema = z.object({
  sku: z.string().optional(),
  itemName: z.string().optional(),
  unit: ItemUnitSchema.optional(),
  itemCategory: z.string().optional(),
});

const ItemSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "sku", "itemName"]).default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedItemQuerySchema = PaginationQuerySchema.merge(
  ItemFilterQuerySchema
)
  .merge(ItemSortQuerySchema)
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
  unit: ItemUnitSchema,
});

export const NutritionalSchema = z.object({
  calories: z.number().default(0),
  protein: z.number().default(0),
  carbs: z.number().default(0),
  fats: z.number().default(0),
});

export const MealSchema = z.object({
  mealCategoryId: ObjectIdSchema,
  mealName: z.string().min(1, "Meal name is required."),
  ingredientEntry: z.array(IngredientEntrySchema),
});

const MealFilterQuerySchema = z.object({
  ingredientName: z.string().optional(),
  unit: ItemUnitSchema.optional(),
});

const MealSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "mealName"]).default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedMealQuerySchema = PaginationQuerySchema.merge(
  MealFilterQuerySchema
)
  .merge(MealSortQuerySchema)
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

export const CreateMealSchema = MealSchema;

export const UpdateMealSchema = CreateMealSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export type IngredientEntry = z.infer<typeof IngredientEntrySchema>;
export type Nutritional = z.infer<typeof NutritionalSchema>;
export type MealValueType = z.infer<typeof MealSchema>;

//Meal Category
export const MealCategorySchema = z.object({
  name: z.string().min(1, "Meal Category is required."),
  description: z.string().optional(),
});

const MealCategoryFilterQuerySchema = z.object({
  ingredientName: z.string().optional(),
  unit: ItemUnitSchema.optional(),
});

const MealCategorySortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "mealName"]).default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedMealCategoryQuerySchema = PaginationQuerySchema.merge(
  MealCategoryFilterQuerySchema
)
  .merge(MealCategorySortQuerySchema)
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

export const CreateMealCategorySchema = MealCategorySchema;
export const UpdateMealCategorySchema =
  CreateMealCategorySchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
  );
export type MealCategoryValueType = z.infer<typeof MealCategorySchema>;

// Meal Plan Meal Zod Schema
export const CreateMealPlanMealSchema = z.object({
  mealPlanId: ObjectIdSchema,
  mealId: ObjectIdSchema,
  nutritional: NutritionalSchema,
});

export type MealPlanMealValueType = z.infer<typeof CreateMealPlanMealSchema>;

export const UpdateMealPlanMealSchema = CreateMealPlanMealSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export const MacrosByMealIdQuerySchema = z.object({
  mealId: ObjectIdSchema,
});

export type MacrosByIdMealType = z.infer<typeof MacrosByMealIdQuerySchema>
