import mongoose, { Query } from "mongoose";
import { NotificationPriority } from "../../notifications/types/notification.types";
import {
  IItemsDocument,
  IItemsModel,
  ItemCategoryEnum,
  ItemPackagingEnum,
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
    itemUnit: {
      type: String,
      enum: Object.values(ItemPackagingEnum),
      default: null,
    },
    itemCategory: {
      type: String,
      enum: Object.values(ItemCategoryEnum),
      default: null,
    },
    currentStock: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number },
    stockStatus: {
      type: String,
      enum: Object.values(NotificationPriority),
      default: NotificationPriority.Good,
    },
    expirationDate: { type: Date, default: null },
    unitCost: { type: Number },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    itemNotes: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Note: SKU is required; generation is handled in the service layer.

// Auto-compute stockStatus based on currentStock and reorderLevel
itemSchema.pre("save", function (next) {
  this.stockStatus = computeStockStatus(this.currentStock, this.reorderLevel);
  next();
});

itemSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate() as Record<string, any> | null;
  if (!update) return next();

  const currentStock = update.currentStock ?? update.$set?.currentStock;
  const reorderLevel = update.reorderLevel ?? update.$set?.reorderLevel;

  if (currentStock !== undefined || reorderLevel !== undefined) {
    const setBlock = update.$set ?? {};
    const stock = currentStock ?? setBlock.currentStock;
    const reorder = reorderLevel ?? setBlock.reorderLevel;

    if (stock !== undefined && reorder !== undefined) {
      if (!update.$set) update.$set = {};
      update.$set.stockStatus = computeStockStatus(stock, reorder);
    }
  }

  next();
});

function computeStockStatus(
  currentStock: number | undefined,
  reorderLevel: number | undefined,
): NotificationPriority {
  const stock = currentStock ?? 0;
  const reorder = reorderLevel ?? 0;

  if (stock <= 0) return NotificationPriority.Critical;
  if (reorder > 0 && stock <= reorder * 0.5) return NotificationPriority.High;
  if (reorder > 0 && stock <= reorder) return NotificationPriority.Medium;
  if (reorder > 0 && stock <= reorder * 1.5) return NotificationPriority.Low;
  return NotificationPriority.Good;
}

// Unique only for active (non-deleted) documents. This allows re-creating the same
itemSchema.index(
  { sku: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);

itemSchema.index(
  { itemName: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);

itemSchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const ItemModel = mongoose.model<IItemsDocument, IItemsModel>(
  "Item",
  itemSchema,
);

export default ItemModel;
