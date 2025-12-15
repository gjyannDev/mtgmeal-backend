import mongoose, { Query } from "mongoose";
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
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    itemNotes: { type: String, default: null }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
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
