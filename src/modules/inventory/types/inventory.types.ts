import mongoose, { Document, Model, Types } from "mongoose";

export enum UnitEnum {
  Kilogram = "kg",
  Gram = "g",
  Piece = "pc",
  Pieces = "pcs",
  Miligram = "mg",
  Pound = "lb",
  Ounce = "oz",
  Liter = "L",
  Gallon = "gl",
  Milimiter = "ml",
}

const MEAL_CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;

export interface IMealIngredient {
  ingredientId: Types.ObjectId;
  ingredientName: string;
  quantity: number;
  unit: UnitEnum;
}

//Items Types
export interface IItems {
  sku: string;
  itemName: string;
  unit: UnitEnum;
  itemCategory: string;
  currentStock: number;
  reorderLevel: number;
  status: boolean;
  unitCost: number;
  itemNotes: string;
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IItemsMethods {}

export interface IItemsDocument extends IItems, Document, IItemsMethods {
  _id: mongoose.Types.ObjectId;
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IItemsModel extends Model<IItemsDocument, {}, IItemsMethods> {}

// Meals types
export interface IMeals {
  mealName: string;
  mealCategoryId: mongoose.Types.ObjectId;
  ingredientEntry: IMealIngredient[];
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IMealsMethods {}

export interface IMealsDocument extends IMeals, Document, IMealsMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealsModel extends Model<IMealsDocument, {}, IMealsMethods> {}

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

// Meal Category
export interface IMealCategory {
  name: string;
  description?: string;
  isDeleted: boolean;
  deletedAt: Date
}

export interface IMealCategoryMethods {}

export interface IMealCategoryDocument
  extends IMealCategory,
    Document,
    IMealCategoryMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealCategoryModel
  extends Model<IMealCategoryDocument, {}, IMealCategoryMethods> {}
