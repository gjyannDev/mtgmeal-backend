"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const purchase_request_types_1 = require("../types/purchase-request.types");
const purchaseRequestItemSchema = new mongoose_1.default.Schema({
    itemId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
    },
    itemName: { type: String, required: true },
    unit: { type: String, required: true },
    orderQty: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, default: null },
    totalCost: { type: Number, default: null },
    currentStock: { type: Number, required: true },
    priority: { type: String, required: true },
}, { _id: false });
const purchaseRequestSchema = new mongoose_1.default.Schema({
    referenceNumber: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true,
    },
    items: {
        type: [purchaseRequestItemSchema],
        required: true,
        validate: {
            validator: (v) => v.length > 0,
            message: "Purchase request must have at least one item.",
        },
    },
    status: {
        type: String,
        enum: Object.values(purchase_request_types_1.PurchaseRequestStatus),
        default: purchase_request_types_1.PurchaseRequestStatus.Draft,
    },
    notes: { type: String, default: null },
    totalItems: { type: Number, required: true },
    totalEstimatedCost: { type: Number, default: null },
    generatedBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "AdminProfile",
        required: true,
    },
    approvedBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "AdminProfile",
        default: null,
    },
    approvedAt: { type: Date, default: null },
    sourceReportRef: { type: String, default: null },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
purchaseRequestSchema.index({ status: 1, createdAt: -1 });
purchaseRequestSchema.virtual("generatedByProfile", {
    ref: "AdminProfile",
    localField: "generatedBy",
    foreignField: "userId",
    justOne: true,
});
purchaseRequestSchema.virtual("approvedByProfile", {
    ref: "AdminProfile",
    localField: "approvedBy",
    foreignField: "userId",
    justOne: true,
});
const PurchaseRequestModel = mongoose_1.default.model("PurchaseRequest", purchaseRequestSchema);
exports.default = PurchaseRequestModel;
