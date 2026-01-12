import mongoose, { Query } from "mongoose";
import {
  IItemsDocument,
  IItemsModel,
  UnitEnum,
} from "../types/inventory.types";

const itemSchema = new mongoose.Schema<IItemsDocument, IItemsModel>(
  {
    sku: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
    },
    unit: { type: String, enum: Object.values(UnitEnum), required: true },
    itemCategory: { type: String },
    currentStock: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number },
    unitCost: { type: Number },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    itemNotes: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Note: SKU is required; generation is handled in the service layer.

// Unique only for active (non-deleted) documents. This allows re-creating the same
itemSchema.index(
  { sku: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  }
);

itemSchema.index(
  { itemName: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  }
);

itemSchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const ItemModel = mongoose.model<IItemsDocument, IItemsModel>(
  "Item",
  itemSchema
);

export default ItemModel;
