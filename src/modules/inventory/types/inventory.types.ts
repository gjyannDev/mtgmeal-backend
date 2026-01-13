import mongoose, { Document, Model, Types } from "mongoose";

export enum UnitEnum {
  Kilogram = "kg",
  Gram = "g",
  Piece = "pc",
  Liter = "L",
  Milliliter = "ml",
}

export interface IMealIngredient {
  ingredientId: Types.ObjectId;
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

// Meal Category
export interface IMealCategory {
  name: string;
  description?: string;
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

// Kitchen Stock Types
export type AggregateIngredientParams = {
  kitchenDateISO: string;
  deliveryArea?: string;
  deliveryWindow?: string;
};
