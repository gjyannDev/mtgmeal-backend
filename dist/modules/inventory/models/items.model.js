"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const notification_types_1 = require("../../notifications/types/notification.types");
const inventory_types_1 = require("../types/inventory.types");
const itemSchema = new mongoose_1.default.Schema({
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
    unit: { type: String, enum: Object.values(inventory_types_1.UnitEnum), required: true },
    itemUnit: {
        type: String,
        enum: Object.values(inventory_types_1.ItemPackagingEnum),
        default: null,
    },
    itemCategory: {
        type: String,
        enum: Object.values(inventory_types_1.ItemCategoryEnum),
        default: null,
    },
    currentStock: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number },
    stockStatus: {
        type: String,
        enum: Object.values(notification_types_1.NotificationPriority),
        default: notification_types_1.NotificationPriority.Good,
    },
    expirationDate: { type: Date, default: null },
    unitCost: { type: Number },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    itemNotes: { type: String, default: null },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
// Note: SKU is required; generation is handled in the service layer.
// Auto-compute stockStatus based on currentStock and reorderLevel
itemSchema.pre("save", function (next) {
    this.stockStatus = computeStockStatus(this.currentStock, this.reorderLevel);
    next();
});
itemSchema.pre("findOneAndUpdate", function (next) {
    const update = this.getUpdate();
    if (!update)
        return next();
    const currentStock = update.currentStock ?? update.$set?.currentStock;
    const reorderLevel = update.reorderLevel ?? update.$set?.reorderLevel;
    if (currentStock !== undefined || reorderLevel !== undefined) {
        const setBlock = update.$set ?? {};
        const stock = currentStock ?? setBlock.currentStock;
        const reorder = reorderLevel ?? setBlock.reorderLevel;
        if (stock !== undefined && reorder !== undefined) {
            if (!update.$set)
                update.$set = {};
            update.$set.stockStatus = computeStockStatus(stock, reorder);
        }
    }
    next();
});
function computeStockStatus(currentStock, reorderLevel) {
    const stock = currentStock ?? 0;
    const reorder = reorderLevel ?? 0;
    if (stock <= 0)
        return notification_types_1.NotificationPriority.Critical;
    if (reorder > 0 && stock <= reorder * 0.5)
        return notification_types_1.NotificationPriority.High;
    if (reorder > 0 && stock <= reorder)
        return notification_types_1.NotificationPriority.Medium;
    if (reorder > 0 && stock <= reorder * 1.5)
        return notification_types_1.NotificationPriority.Low;
    return notification_types_1.NotificationPriority.Good;
}
// Unique only for active (non-deleted) documents. This allows re-creating the same
itemSchema.index({ sku: 1 }, {
    unique: true,
    partialFilterExpression: { isDeleted: false },
});
itemSchema.index({ itemName: 1 }, {
    unique: true,
    partialFilterExpression: { isDeleted: false },
});
itemSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});
const ItemModel = mongoose_1.default.model("Item", itemSchema);
exports.default = ItemModel;
