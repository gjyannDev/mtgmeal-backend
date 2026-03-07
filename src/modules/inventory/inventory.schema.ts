import { Types } from "mongoose";
import z from "zod";
import {
  ItemCategoryEnum,
  ItemPackagingEnum,
  UnitEnum,
} from "./types/inventory.types";
import { PurchaseRequestStatus } from "./types/purchase-request.types";
import {
  DateSchema,
  ObjectIdSchema,
  PaginationQuerySchema,
} from "@/shared/schema/common.schema";

export const ItemUnitSchema = z
  .enum([
    UnitEnum.Kilogram,
    UnitEnum.Gram,
    UnitEnum.Piece,
    UnitEnum.Liter,
    UnitEnum.Milliliter,
  ] as const)
  .refine((val) => Object.values(UnitEnum).includes(val), {
    message: "Unit must be a valid option",
  });

export const ItemPackagingSchema = z
  .enum(Object.values(ItemPackagingEnum))
  .optional();

export const ItemCategorySchema = z
  .enum(Object.values(ItemCategoryEnum))
  .optional();

// Item Library Zod Schema
export const ItemSchema = z.object({
  sku: z
    .string()
    .transform((val) => val.toUpperCase().trim())
    .optional(),
  itemName: z
    .string()
    .min(1, { message: "Item name is required" })
    .transform((val) => val.trim()),
  unit: ItemUnitSchema,
  itemUnit: ItemPackagingSchema,
  itemCategory: ItemCategorySchema,
  itemNotes: z.string().optional(),
  currentStock: z.number().refine((val) => !isNaN(val), {
    message: "Current stock must be a number",
  }),
  reorderLevel: z.number().optional(),
  expirationDate: z.coerce.date().optional().nullable(),
  unitCost: z
    .number()
    .nonnegative("Purchast cost cannot be negative.")
    .optional(),
});

export type ItemValueType = z.infer<typeof ItemSchema>;

export const CreateItemSchema = ItemSchema;

export const UpdateItemSchema = CreateItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" },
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

export const PaginatedItemQuerySchema = PaginationQuerySchema.and(
  ItemFilterQuerySchema,
)
  .and(ItemSortQuerySchema)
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
export const IngredientEntrySchema = z
  .object({
    ingredientId: z
      .string()
      .refine((val) => Types.ObjectId.isValid(val), {
        message: "Invalid ingredient ID",
      })
      .transform((val) => new Types.ObjectId(val)),
    quantity: z.number().positive("Quantity must be greater than 0."),
    unit: ItemUnitSchema,
  })
  .superRefine((val, ctx) => {
    const u = val.unit;
    const q = val.quantity;

    const min = u === UnitEnum.Kilogram || u === UnitEnum.Liter ? 0.01 : 1;
    const needsInteger = u === UnitEnum.Piece;

    if (q < min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Minimum is ${min} for unit ${u}`,
        path: ["quantity"],
      });
    }
    if (needsInteger && !Number.isInteger(q)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pieces must be a whole number",
        path: ["quantity"],
      });
    }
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
  allergenTags: z.array(z.string()).default([]),
});

const MealFilterQuerySchema = z.object({
  ingredientName: z.string().optional(),
  unit: ItemUnitSchema.optional(),
});

const MealSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt", "mealName"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedMealQuerySchema = PaginationQuerySchema.and(
  MealFilterQuerySchema,
)
  .and(MealSortQuerySchema)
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
  { message: "At least one field must be provided for update" },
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

export const PaginatedMealCategoryQuerySchema = PaginationQuerySchema.and(
  MealCategoryFilterQuerySchema,
)
  .and(MealCategorySortQuerySchema)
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
    { message: "At least one field must be provided for update" },
  );
export type MealCategoryValueType = z.infer<typeof MealCategorySchema>;

// Meal Plan Meal Zod Schema
export const CreateMealPlanMealSchema = z.object({
  mealPlanId: ObjectIdSchema,
  mealId: ObjectIdSchema,
  nutritional: NutritionalSchema,
});

export type MealPlanMealValueType = z.infer<typeof CreateMealPlanMealSchema>;

export const UpdateMealPlanMealSchema =
  CreateMealPlanMealSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" },
  );

export const MacrosByMealIdQuerySchema = z.object({
  mealId: ObjectIdSchema,
});

export type MacrosByIdMealType = z.infer<typeof MacrosByMealIdQuerySchema>;

//Deduct Inventory Zod Schema
export const DeductKitchenStockSchema = z.object({
  kitchenDate: DateSchema,
});

export const AggregatedIngredientSchema = z.object({
  kitchenDate: DateSchema,
});

//Stock Alert Zod Schema
const NotificationFilterQuerySchema = z.object({
  category: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
});

const NotificationSortQuerySchema = z.object({
  sortBy: z
    .enum(["createdAt", "priority", "category", "status"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedNotificationQuerySchema = PaginationQuerySchema.and(
  NotificationFilterQuerySchema,
)
  .and(NotificationSortQuerySchema)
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

//Stock Alert
export const StockAlertSummarySchema = PaginationQuerySchema.extend({
  forecastDays: z.coerce.number().positive().optional().default(14),
  safetyBufferPercent: z.coerce.number().positive().optional().default(20),
  includeItems: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .transform((val) => val === "true" || val === true)
    .optional(),
});

// Stock Adjustment
export const StockAdjustmentSchema = z.object({
  itemId: ObjectIdSchema,
  type: z.enum(["stock_in", "stock_out"]),
  quantity: z.number().positive("Quantity must be greater than 0."),
  reason: z.string().min(1, "Reason is required.").trim(),
  notes: z.string().optional(),
});

export type StockAdjustmentValueType = z.infer<typeof StockAdjustmentSchema>;

// Meal Options
export const MealOptionsQuerySchema = z.object({
  slot: z.enum(["breakfast", "snack", "meal1", "meal2", "meal3"]).optional(),
});

// Purchase Request Schemas
export const GeneratePurchaseRequestSchema = z.object({
  notes: z.string().optional(),
  forecastDays: z.number().positive().optional(),
  safetyBufferPercent: z.number().positive().optional(),
  sourceReportRef: z.string().optional(),
});

export const PaginatedPurchaseRequestQuerySchema = PaginationQuerySchema.extend(
  {
    status: z
      .enum([
        PurchaseRequestStatus.Draft,
        PurchaseRequestStatus.Approved,
        PurchaseRequestStatus.Ordered,
        PurchaseRequestStatus.Received,
        PurchaseRequestStatus.Cancelled,
      ])
      .optional(),
  },
);

export const UpdatePurchaseRequestStatusSchema = z.object({
  status: z.enum([
    PurchaseRequestStatus.Draft,
    PurchaseRequestStatus.Approved,
    PurchaseRequestStatus.Ordered,
    PurchaseRequestStatus.Received,
    PurchaseRequestStatus.Cancelled,
  ]),
});

export const UpdatePurchaseRequestItemsSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid item ID"),
        orderQty: z.number().nonnegative("Order quantity cannot be negative."),
      }),
    )
    .min(1, "At least one item is required."),
});
