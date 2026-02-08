"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const addressSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    fullName: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
    phone: { type: String },
    isDefault: { type: Boolean, default: false },
    email: { type: String, required: true },
    coordinates: {
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
        accuracy: {
            type: String,
            enum: ["rooftop", "street", "city", "none", "manual"],
            default: null,
        },
    },
}, { timestamps: true });
const AddressModel = mongoose_1.default.model("Address", addressSchema);
exports.default = AddressModel;
