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
  Milimiter = "ml"
}

export interface IMealIngredient {
  ingredientId: Types.ObjectId;
  ingredientName: string;
  quantity: number;
  unit: UnitEnum;
}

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

export interface IMeals {
  mealName: string;
  mealCategory: string;
  nutritional: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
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
