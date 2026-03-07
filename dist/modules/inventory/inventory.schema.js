"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdatePurchaseRequestItemsSchema = exports.UpdatePurchaseRequestStatusSchema = exports.PaginatedPurchaseRequestQuerySchema = exports.GeneratePurchaseRequestSchema = exports.MealOptionsQuerySchema = exports.StockAdjustmentSchema = exports.StockAlertSummarySchema = exports.PaginatedNotificationQuerySchema = exports.AggregatedIngredientSchema = exports.DeductKitchenStockSchema = exports.MacrosByMealIdQuerySchema = exports.UpdateMealPlanMealSchema = exports.CreateMealPlanMealSchema = exports.UpdateMealCategorySchema = exports.CreateMealCategorySchema = exports.PaginatedMealCategoryQuerySchema = exports.MealCategorySchema = exports.UpdateMealSchema = exports.CreateMealSchema = exports.PaginatedMealQuerySchema = exports.MealSchema = exports.NutritionalSchema = exports.IngredientEntrySchema = exports.PaginatedItemQuerySchema = exports.UpdateItemSchema = exports.CreateItemSchema = exports.ItemSchema = exports.ItemCategorySchema = exports.ItemPackagingSchema = exports.ItemUnitSchema = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = __importDefault(require("zod"));
const inventory_types_1 = require("./types/inventory.types");
const purchase_request_types_1 = require("./types/purchase-request.types");
const common_schema_1 = require("../../shared/schema/common.schema");
exports.ItemUnitSchema = zod_1.default
    .enum([
    inventory_types_1.UnitEnum.Kilogram,
    inventory_types_1.UnitEnum.Gram,
    inventory_types_1.UnitEnum.Piece,
    inventory_types_1.UnitEnum.Liter,
    inventory_types_1.UnitEnum.Milliliter,
])
    .refine((val) => Object.values(inventory_types_1.UnitEnum).includes(val), {
    message: "Unit must be a valid option",
});
exports.ItemPackagingSchema = zod_1.default
    .enum(Object.values(inventory_types_1.ItemPackagingEnum))
    .optional();
exports.ItemCategorySchema = zod_1.default
    .enum(Object.values(inventory_types_1.ItemCategoryEnum))
    .optional();
// Item Library Zod Schema
exports.ItemSchema = zod_1.default.object({
    sku: zod_1.default
        .string()
        .transform((val) => val.toUpperCase().trim())
        .optional(),
    itemName: zod_1.default
        .string()
        .min(1, { message: "Item name is required" })
        .transform((val) => val.trim()),
    unit: exports.ItemUnitSchema,
    itemUnit: exports.ItemPackagingSchema,
    itemCategory: exports.ItemCategorySchema,
    itemNotes: zod_1.default.string().optional(),
    currentStock: zod_1.default.number().refine((val) => !isNaN(val), {
        message: "Current stock must be a number",
    }),
    reorderLevel: zod_1.default.number().optional(),
    expirationDate: zod_1.default.coerce.date().optional().nullable(),
    unitCost: zod_1.default
        .number()
        .nonnegative("Purchast cost cannot be negative.")
        .optional(),
});
exports.CreateItemSchema = exports.ItemSchema;
exports.UpdateItemSchema = exports.CreateItemSchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
const ItemFilterQuerySchema = zod_1.default.object({
    sku: zod_1.default.string().optional(),
    itemName: zod_1.default.string().optional(),
    unit: exports.ItemUnitSchema.optional(),
    itemCategory: zod_1.default.string().optional(),
});
const ItemSortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default.enum(["createdAt", "sku", "itemName"]).default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedItemQuerySchema = common_schema_1.PaginationQuerySchema.and(ItemFilterQuerySchema)
    .and(ItemSortQuerySchema)
    .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: Object.keys(filters).length ? filters : {},
        sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
        },
    };
});
// Meal Library Zod Schema
exports.IngredientEntrySchema = zod_1.default
    .object({
    ingredientId: zod_1.default
        .string()
        .refine((val) => mongoose_1.Types.ObjectId.isValid(val), {
        message: "Invalid ingredient ID",
    })
        .transform((val) => new mongoose_1.Types.ObjectId(val)),
    quantity: zod_1.default.number().positive("Quantity must be greater than 0."),
    unit: exports.ItemUnitSchema,
})
    .superRefine((val, ctx) => {
    const u = val.unit;
    const q = val.quantity;
    const min = u === inventory_types_1.UnitEnum.Kilogram || u === inventory_types_1.UnitEnum.Liter ? 0.01 : 1;
    const needsInteger = u === inventory_types_1.UnitEnum.Piece;
    if (q < min) {
        ctx.addIssue({
            code: zod_1.default.ZodIssueCode.custom,
            message: `Minimum is ${min} for unit ${u}`,
            path: ["quantity"],
        });
    }
    if (needsInteger && !Number.isInteger(q)) {
        ctx.addIssue({
            code: zod_1.default.ZodIssueCode.custom,
            message: "Pieces must be a whole number",
            path: ["quantity"],
        });
    }
});
exports.NutritionalSchema = zod_1.default.object({
    calories: zod_1.default.number().default(0),
    protein: zod_1.default.number().default(0),
    carbs: zod_1.default.number().default(0),
    fats: zod_1.default.number().default(0),
});
exports.MealSchema = zod_1.default.object({
    mealCategoryId: common_schema_1.ObjectIdSchema,
    mealName: zod_1.default.string().min(1, "Meal name is required."),
    ingredientEntry: zod_1.default.array(exports.IngredientEntrySchema),
    allergenTags: zod_1.default.array(zod_1.default.string()).default([]),
});
const MealFilterQuerySchema = zod_1.default.object({
    ingredientName: zod_1.default.string().optional(),
    unit: exports.ItemUnitSchema.optional(),
});
const MealSortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default.enum(["createdAt", "mealName"]).default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedMealQuerySchema = common_schema_1.PaginationQuerySchema.and(MealFilterQuerySchema)
    .and(MealSortQuerySchema)
    .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: Object.keys(filters).length ? filters : {},
        sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
        },
    };
});
exports.CreateMealSchema = exports.MealSchema;
exports.UpdateMealSchema = exports.CreateMealSchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
//Meal Category
exports.MealCategorySchema = zod_1.default.object({
    name: zod_1.default.string().min(1, "Meal Category is required."),
    description: zod_1.default.string().optional(),
});
const MealCategoryFilterQuerySchema = zod_1.default.object({
    ingredientName: zod_1.default.string().optional(),
    unit: exports.ItemUnitSchema.optional(),
});
const MealCategorySortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default.enum(["createdAt", "mealName"]).default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedMealCategoryQuerySchema = common_schema_1.PaginationQuerySchema.and(MealCategoryFilterQuerySchema)
    .and(MealCategorySortQuerySchema)
    .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: Object.keys(filters).length ? filters : {},
        sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
        },
    };
});
exports.CreateMealCategorySchema = exports.MealCategorySchema;
exports.UpdateMealCategorySchema = exports.CreateMealCategorySchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
// Meal Plan Meal Zod Schema
exports.CreateMealPlanMealSchema = zod_1.default.object({
    mealPlanId: common_schema_1.ObjectIdSchema,
    mealId: common_schema_1.ObjectIdSchema,
    nutritional: exports.NutritionalSchema,
});
exports.UpdateMealPlanMealSchema = exports.CreateMealPlanMealSchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
exports.MacrosByMealIdQuerySchema = zod_1.default.object({
    mealId: common_schema_1.ObjectIdSchema,
});
//Deduct Inventory Zod Schema
exports.DeductKitchenStockSchema = zod_1.default.object({
    kitchenDate: common_schema_1.DateSchema,
});
exports.AggregatedIngredientSchema = zod_1.default.object({
    kitchenDate: common_schema_1.DateSchema,
});
//Stock Alert Zod Schema
const NotificationFilterQuerySchema = zod_1.default.object({
    category: zod_1.default.string().optional(),
    priority: zod_1.default.string().optional(),
    status: zod_1.default.string().optional(),
});
const NotificationSortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default
        .enum(["createdAt", "priority", "category", "status"])
        .default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedNotificationQuerySchema = common_schema_1.PaginationQuerySchema.and(NotificationFilterQuerySchema)
    .and(NotificationSortQuerySchema)
    .transform((query) => {
    const { pageIndex, pageSize, sortBy, sortOrder, ...filters } = query;
    return {
        pageIndex,
        pageSize,
        filter: Object.keys(filters).length ? filters : {},
        sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
        },
    };
});
//Stock Alert
exports.StockAlertSummarySchema = common_schema_1.PaginationQuerySchema.extend({
    forecastDays: zod_1.default.coerce.number().positive().optional().default(14),
    safetyBufferPercent: zod_1.default.coerce.number().positive().optional().default(20),
    includeItems: zod_1.default
        .union([zod_1.default.literal("true"), zod_1.default.literal("false"), zod_1.default.boolean()])
        .transform((val) => val === "true" || val === true)
        .optional(),
});
// Stock Adjustment
exports.StockAdjustmentSchema = zod_1.default.object({
    itemId: common_schema_1.ObjectIdSchema,
    type: zod_1.default.enum(["stock_in", "stock_out"]),
    quantity: zod_1.default.number().positive("Quantity must be greater than 0."),
    reason: zod_1.default.string().min(1, "Reason is required.").trim(),
    notes: zod_1.default.string().optional(),
});
// Meal Options
exports.MealOptionsQuerySchema = zod_1.default.object({
    slot: zod_1.default.enum(["breakfast", "snack", "meal1", "meal2", "meal3"]).optional(),
});
// Purchase Request Schemas
exports.GeneratePurchaseRequestSchema = zod_1.default.object({
    notes: zod_1.default.string().optional(),
    forecastDays: zod_1.default.number().positive().optional(),
    safetyBufferPercent: zod_1.default.number().positive().optional(),
    sourceReportRef: zod_1.default.string().optional(),
});
exports.PaginatedPurchaseRequestQuerySchema = common_schema_1.PaginationQuerySchema.extend({
    status: zod_1.default
        .enum([
        purchase_request_types_1.PurchaseRequestStatus.Draft,
        purchase_request_types_1.PurchaseRequestStatus.Approved,
        purchase_request_types_1.PurchaseRequestStatus.Ordered,
        purchase_request_types_1.PurchaseRequestStatus.Received,
        purchase_request_types_1.PurchaseRequestStatus.Cancelled,
    ])
        .optional(),
});
exports.UpdatePurchaseRequestStatusSchema = zod_1.default.object({
    status: zod_1.default.enum([
        purchase_request_types_1.PurchaseRequestStatus.Draft,
        purchase_request_types_1.PurchaseRequestStatus.Approved,
        purchase_request_types_1.PurchaseRequestStatus.Ordered,
        purchase_request_types_1.PurchaseRequestStatus.Received,
        purchase_request_types_1.PurchaseRequestStatus.Cancelled,
    ]),
});
exports.UpdatePurchaseRequestItemsSchema = zod_1.default.object({
    items: zod_1.default
        .array(zod_1.default.object({
        itemId: zod_1.default.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid item ID"),
        orderQty: zod_1.default.number().nonnegative("Order quantity cannot be negative."),
    }))
        .min(1, "At least one item is required."),
});
