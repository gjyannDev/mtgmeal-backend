import mongoose, { Document, Model } from "mongoose";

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
}

export interface IMealPlanCategoryMethods {}

export interface IMealPlanCategoryDocument
  extends IMealPlanCategory,
    Document,
    IMealPlanCategoryMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealPlanCategoryModel
  extends Model<IMealPlanCategoryDocument, {}, IMealPlanCategoryMethods> {}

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
  extends IMealPlanMeal,
    Document,
    IMealPlanMealMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealPlanMealModel
  extends Model<IMealPlanMealDocument, {}, IMealPlanMealMethods> {}
