"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const kitchen_stock_types_1 = require("../../../modules/inventory/types/kitchen.stock.types");
const mongoose_1 = __importDefault(require("mongoose"));
const InventoryDeductionRunSchema = new mongoose_1.default.Schema({
    kitchenDate: { type: String, required: true, unique: true, index: true },
    status: {
        type: String,
        enum: Object.values(kitchen_stock_types_1.DeductionRunStatus),
        default: kitchen_stock_types_1.DeductionRunStatus.Processing,
        required: true,
    },
    attemptCount: { type: Number, default: 0 },
    processedAt: { type: Date, default: null },
    lastError: { type: String, default: null },
    meta: { type: Object, default: {} },
}, { timestamps: true });
const InventoryDeductionRunModel = mongoose_1.default.model("Inventory Deduction Run", InventoryDeductionRunSchema);
exports.default = InventoryDeductionRunModel;
