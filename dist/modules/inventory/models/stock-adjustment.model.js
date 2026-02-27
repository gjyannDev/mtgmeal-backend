"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const inventory_types_1 = require("../types/inventory.types");
const stock_adjustment_types_1 = require("../types/stock-adjustment.types");
const stockAdjustmentSchema = new mongoose_1.default.Schema({
    itemId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
    },
    type: {
        type: String,
        enum: Object.values(stock_adjustment_types_1.StockAdjustmentTypeEnum),
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 0,
    },
    unit: {
        type: String,
        enum: Object.values(inventory_types_1.UnitEnum),
        required: true,
    },
    reason: {
        type: String,
        required: true,
        trim: true,
    },
    notes: {
        type: String,
        default: null,
        trim: true,
    },
    previousStock: {
        type: Number,
        required: true,
    },
    newStock: {
        type: Number,
        required: true,
    },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
stockAdjustmentSchema.index({ itemId: 1, createdAt: -1 });
const StockAdjustmentModel = mongoose_1.default.model("StockAdjustment", stockAdjustmentSchema);
exports.default = StockAdjustmentModel;
