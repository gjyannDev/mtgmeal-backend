import z from "zod";
import {
  MealPlanStatusEnum,
  MenuSlots,
  WeeklyMenuStatus,
} from "./types/meal.plan.types";
import {
  DateSchema,
  ObjectIdSchema,
  PaginationQuerySchema,
} from "@/shared/schema/common.schema";

//Meal Plan Category Zod Schema
const pipedUrlSchema = z.string().trim().min(1, "Image URL is required");

export const ThumbnailImageSchema = z.object({
  url: pipedUrlSchema,
  originalName: z.string().optional(),
  mimeType: z.string().optional(),
  sizeInKb: z.number().optional(),
});

export const PricePerBundleSchema = z.object({
  days: z.number().int().min(1, "Days must be at least 1"),
  price: z.number().nonnegative(),
});

const DayBundleSchema = z
  .number()
  .int()
  .min(1, "Minimum is 1")
  .max(99, "Maximum 2 digits allowed");

export const MealPlanOptionSchema = z.object({
  label: z.string().min(1, "Label is required"),
  calories: z.number().int().nonnegative(),
  mealsPerDay: z.number().int().min(1, "Meals per day must be at least 1"),
  pricesPerBundle: z.array(PricePerBundleSchema),
});

export const MealPlanCategorySchema = z.object({
  mealPlanName: z.string().trim().min(1, "Meal Plan Name is Required."),
  status: z.enum([MealPlanStatusEnum.Active, MealPlanStatusEnum.Inactive]),
  description: z.string().min(1, "Descriptio is Required."),
  thumbnailImages: z.array(ThumbnailImageSchema),
  dayBundles: z.array(DayBundleSchema),
  options: z.array(MealPlanOptionSchema),
});

export type MealPlanCategoryType = z.infer<typeof MealPlanCategorySchema>;

export const CreateMealPlanCategorySchema = MealPlanCategorySchema;

export const UpdateMealPlanCategorySchema =
  MealPlanCategorySchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" },
  );

export type UpdateMealPlanCategoryType = z.infer<
  typeof UpdateMealPlanCategorySchema
>;

// Weekly Menu Schema
const WeeklyMenuSlotSchema = z.object({
  slot: z.enum([
    MenuSlots.Breakfast,
    MenuSlots.Snack,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
  ]),
  mealId: ObjectIdSchema,
});

const WeeklyMenuDaySchema = z.object({
  date: DateSchema,
  slots: z.array(WeeklyMenuSlotSchema).default([]),
});

export const WeeklyMenuSchema = z.object({
  mealPlanId: ObjectIdSchema,
  weekStart: DateSchema,
  weekEnd: DateSchema,
  status: z.enum([WeeklyMenuStatus.Published, WeeklyMenuStatus.Draft]),
  days: z.array(WeeklyMenuDaySchema).default([]),
});

const UpdateWeeklyMenuSchema = WeeklyMenuDaySchema.extend({
  status: z.enum([WeeklyMenuStatus.Published, WeeklyMenuStatus.Draft]),
});

const WeeklyMenuFilterQuerySchema = z.object({
  startDate: DateSchema.optional(),
  mealPlan: z.string().optional(),
});

const WeeklyMenuSortQuerySchema = z.object({
  sortBy: z.enum(["createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const PaginatedWeeklyMenuQuerySchema = PaginationQuerySchema.merge(
  WeeklyMenuFilterQuerySchema,
)
  .merge(WeeklyMenuSortQuerySchema)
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

export type WeeklyMenuValueTypes = z.infer<typeof WeeklyMenuSchema>;

export const CreateWeeklyMenuSchema = WeeklyMenuSchema;
export const FullUpdateWeeklyMenuSchema = WeeklyMenuSchema;
export const UpdateWeeklyMenuValueTypes = UpdateWeeklyMenuSchema.partial();

// Chatbot Schema
const ChatbotMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1, "Message content is required"),
});

export const ChatbotQuestionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Question is required")
    .max(500, "Question must be under 500 characters"),
  conversationHistory: z.array(ChatbotMessageSchema).default([]),
});
