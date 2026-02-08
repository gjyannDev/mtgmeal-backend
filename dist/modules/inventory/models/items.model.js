"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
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
    itemCategory: { type: String },
    currentStock: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number },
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
