"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const deliveryAreaSchema = new mongoose_1.default.Schema({
    areaName: { type: String, required: true, unique: true },
    deliveryFee: { type: Number, required: true },
}, { timestamps: true });
const DeliveryArea = mongoose_1.default.model("DeliveryArea", deliveryAreaSchema);
exports.default = DeliveryArea;
