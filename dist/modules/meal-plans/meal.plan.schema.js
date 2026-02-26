"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatbotQuestionSchema = exports.UpdateWeeklyMenuValueTypes = exports.FullUpdateWeeklyMenuSchema = exports.CreateWeeklyMenuSchema = exports.PaginatedWeeklyMenuQuerySchema = exports.WeeklyMenuSchema = exports.UpdateMealPlanCategorySchema = exports.CreateMealPlanCategorySchema = exports.MealPlanCategorySchema = exports.MealPlanOptionSchema = exports.PricePerBundleSchema = exports.ThumbnailImageSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const meal_plan_types_1 = require("./types/meal.plan.types");
const common_schema_1 = require("../../shared/schema/common.schema");
//Meal Plan Category Zod Schema
const pipedUrlSchema = zod_1.default.string().trim().min(1, "Image URL is required");
exports.ThumbnailImageSchema = zod_1.default.object({
    url: pipedUrlSchema,
    originalName: zod_1.default.string().optional(),
    mimeType: zod_1.default.string().optional(),
    sizeInKb: zod_1.default.number().optional(),
});
exports.PricePerBundleSchema = zod_1.default.object({
    days: zod_1.default.number().int().min(1, "Days must be at least 1"),
    price: zod_1.default.number().nonnegative(),
});
const DayBundleSchema = zod_1.default
    .number()
    .int()
    .min(1, "Minimum is 1")
    .max(99, "Maximum 2 digits allowed");
exports.MealPlanOptionSchema = zod_1.default.object({
    label: zod_1.default.string().min(1, "Label is required"),
    calories: zod_1.default.number().int().nonnegative(),
    mealsPerDay: zod_1.default.number().int().min(1, "Meals per day must be at least 1"),
    pricesPerBundle: zod_1.default.array(exports.PricePerBundleSchema),
});
exports.MealPlanCategorySchema = zod_1.default.object({
    mealPlanName: zod_1.default.string().trim().min(1, "Meal Plan Name is Required."),
    status: zod_1.default.enum([meal_plan_types_1.MealPlanStatusEnum.Active, meal_plan_types_1.MealPlanStatusEnum.Inactive]),
    description: zod_1.default.string().min(1, "Descriptio is Required."),
    thumbnailImages: zod_1.default.array(exports.ThumbnailImageSchema),
    dayBundles: zod_1.default.array(DayBundleSchema),
    options: zod_1.default.array(exports.MealPlanOptionSchema),
});
exports.CreateMealPlanCategorySchema = exports.MealPlanCategorySchema;
exports.UpdateMealPlanCategorySchema = exports.MealPlanCategorySchema.partial().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided for update" });
// Weekly Menu Schema
const WeeklyMenuSlotSchema = zod_1.default.object({
    slot: zod_1.default.enum([
        meal_plan_types_1.MenuSlots.Breakfast,
        meal_plan_types_1.MenuSlots.Snack,
        meal_plan_types_1.MenuSlots.MealOne,
        meal_plan_types_1.MenuSlots.MealTwo,
        meal_plan_types_1.MenuSlots.MealThree,
    ]),
    mealId: common_schema_1.ObjectIdSchema,
});
const WeeklyMenuDaySchema = zod_1.default.object({
    date: common_schema_1.DateSchema,
    slots: zod_1.default.array(WeeklyMenuSlotSchema).default([]),
});
exports.WeeklyMenuSchema = zod_1.default.object({
    mealPlanId: common_schema_1.ObjectIdSchema,
    weekStart: common_schema_1.DateSchema,
    weekEnd: common_schema_1.DateSchema,
    status: zod_1.default.enum([meal_plan_types_1.WeeklyMenuStatus.Published, meal_plan_types_1.WeeklyMenuStatus.Draft]),
    days: zod_1.default.array(WeeklyMenuDaySchema).default([]),
});
const UpdateWeeklyMenuSchema = WeeklyMenuDaySchema.extend({
    status: zod_1.default.enum([meal_plan_types_1.WeeklyMenuStatus.Published, meal_plan_types_1.WeeklyMenuStatus.Draft]),
});
const WeeklyMenuFilterQuerySchema = zod_1.default.object({
    startDate: common_schema_1.DateSchema.optional(),
    mealPlan: zod_1.default.string().optional(),
});
const WeeklyMenuSortQuerySchema = zod_1.default.object({
    sortBy: zod_1.default.enum(["createdAt"]).default("createdAt"),
    sortOrder: zod_1.default.enum(["asc", "desc"]).default("desc"),
});
exports.PaginatedWeeklyMenuQuerySchema = common_schema_1.PaginationQuerySchema.merge(WeeklyMenuFilterQuerySchema)
    .merge(WeeklyMenuSortQuerySchema)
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
exports.CreateWeeklyMenuSchema = exports.WeeklyMenuSchema;
exports.FullUpdateWeeklyMenuSchema = exports.WeeklyMenuSchema;
exports.UpdateWeeklyMenuValueTypes = UpdateWeeklyMenuSchema.partial();
// Chatbot Schema
const ChatbotMessageSchema = zod_1.default.object({
    role: zod_1.default.enum(["user", "assistant"]),
    content: zod_1.default.string().min(1, "Message content is required"),
});
exports.ChatbotQuestionSchema = zod_1.default.object({
    question: zod_1.default
        .string()
        .trim()
        .min(1, "Question is required")
        .max(500, "Question must be under 500 characters"),
    conversationHistory: zod_1.default.array(ChatbotMessageSchema).default([]),
});
