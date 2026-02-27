"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const delivery_label_types_1 = require("../types/delivery-label.types");
const ScanHistoryEntrySchema = new mongoose_1.default.Schema({
    scannedAt: { type: Date, required: true },
    riderId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "RiderProfile",
        default: null,
    },
    action: {
        type: String,
        enum: Object.values(delivery_label_types_1.QrScanAction),
        required: true,
    },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, default: null },
    ipAddress: { type: String, default: null },
}, { _id: false });
const DeliveryLabelSchema = new mongoose_1.default.Schema({
    deliveryTaskId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "DeliveryTask",
        required: true,
    },
    orderId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Orders",
        required: true,
        unique: true,
    },
    token: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    validDate: {
        type: String,
        required: true,
        index: true,
    },
    tokenStatus: {
        type: String,
        enum: Object.values(delivery_label_types_1.LabelTokenStatus),
        default: delivery_label_types_1.LabelTokenStatus.Active,
    },
    usedAt: { type: Date, default: null },
    generatedAt: { type: Date, default: Date.now },
    scanHistory: {
        type: [ScanHistoryEntrySchema],
        default: [],
    },
}, { timestamps: true });
DeliveryLabelSchema.index({ deliveryTaskId: 1, validDate: 1 });
DeliveryLabelSchema.index({ orderId: 1, validDate: 1 });
DeliveryLabelSchema.index({ tokenStatus: 1, validDate: 1 });
const DeliveryLabel = mongoose_1.default.model("DeliveryLabel", DeliveryLabelSchema);
exports.default = DeliveryLabel;
