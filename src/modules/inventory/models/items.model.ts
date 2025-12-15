import mongoose from "mongoose";
import { IItemsDocument, IItemsModel } from "../types/inventory.types";

const itemSchema = new mongoose.Schema<IItemsDocument, IItemsModel>(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    itemName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    unit: { type: String, required: true },
    itemCategory: { type: String },
    currentStock: { type: Number, required: true },
    reorderLevel: { type: Number },
    unitCost: { type: Number },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

const ItemModel = mongoose.model<IItemsDocument, IItemsModel>(
  "Item",
  itemSchema
);

export default ItemModel;
