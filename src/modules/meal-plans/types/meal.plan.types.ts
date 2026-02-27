import { ObjectIdSchema } from "@/shared/schema/common.schema";
import mongoose, { Document, Model } from "mongoose";

//Meal Plan Category Types
export enum MealPlanStatusEnum {
  Active = "active",
  Inactive = "inactive",
}
export type MealPlanStatus =
  | MealPlanStatusEnum.Active
  | MealPlanStatusEnum.Inactive;

export interface ThumbnailImage {
  url: string;
  originalName?: string;
  mimeType?: string;
  sizeInKb?: number;
}

export interface PricePerBundle {
  days: number;
  price: number;
}

export interface MealPlanOption {
  label: string;
  calories: number;
  mealsPerDay: number;
  pricesPerBundle: PricePerBundle[];
}

export interface IMealPlanCategory {
  mealPlanName: string;
  status: MealPlanStatus;
  description?: string;
  thumbnailImages: ThumbnailImage[];
  dayBundles: number[];
  options: MealPlanOption[];
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IMealPlanCategoryMethods {}

export interface IMealPlanCategoryDocument
  extends IMealPlanCategory, Document, IMealPlanCategoryMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealPlanCategoryModel extends Model<
  IMealPlanCategoryDocument,
  {},
  IMealPlanCategoryMethods
> {}

// Meal Plan Meal Types
export interface IMealPlanMeal {
  mealPlanId: mongoose.Types.ObjectId;
  mealId: mongoose.Types.ObjectId;
  nutritional: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
}

export interface IMealPlanMealMethods {}

export interface IMealPlanMealDocument
  extends IMealPlanMeal, Document, IMealPlanMealMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealPlanMealModel extends Model<
  IMealPlanMealDocument,
  {},
  IMealPlanMealMethods
> {}

// Weekly Menu Types
export enum WeeklyMenuStatus {
  Published = "published",
  Draft = "draft",
}

export enum MenuSlots {
  Breakfast = "breakfast",
  Snack = "snack",
  MealOne = "meal1",
  MealTwo = "meal2",
  MealThree = "meal3",
}

export interface IWeeklyMenuSlot {
  slot: MenuSlots;
  mealId: mongoose.Types.ObjectId;
}

export interface IWeeklyMenuDay {
  date: string;
  slots: IWeeklyMenuSlot[];
}

export interface IWeeklyMenu {
  mealPlanId: mongoose.Types.ObjectId;
  weekStart: string;
  weekEnd: string;
  status: WeeklyMenuStatus;
  days: IWeeklyMenuDay[];
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IWeeklyMenuMethods {}

export interface IWeeklyMenuDocument
  extends IWeeklyMenu, Document, IWeeklyMenuMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWeeklyMenuModel extends Model<
  IWeeklyMenuDocument,
  {},
  IWeeklyMenuMethods
> {}

export type UpdateDaySlotsParams = {
  id: string;
  date: string;
  slots: {
    slot: string;
    mealId: string;
  }[];
  status: WeeklyMenuStatus;
};

export type TargetSlotTypes = {
  slot: MenuSlots;
  mealId: typeof ObjectIdSchema;
};

// Chatbot Types
export interface ChatbotMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatbotQuestionParams {
  question: string;
  conversationHistory?: ChatbotMessage[];
}

export interface ChatbotResponse {
  answer: string;
}
