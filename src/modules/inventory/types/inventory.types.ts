import mongoose, { Document, Model } from "mongoose";

export enum UnitEnum {
  Kilogram = "kg",
  Gram = "g",
  Piece = "pc",
  Pieces = "pcs",
  Miligram = "mg",
  Pound = "lb",
  Ounce = "oz",
  Liter = "L",
  Gallon = "Gl",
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
