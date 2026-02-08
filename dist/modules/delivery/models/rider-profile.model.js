"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const RiderProfileSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
    },
    deliveryAreas: [{ type: String, required: true }],
    availableWindows: [{ type: String, required: true }],
    vehicleType: { type: String, default: "" },
    vehiclePlateNumber: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    phoneNumber: { type: String, default: "" },
    riderName: { type: String, default: null },
    // GPS Tracking Fields
    isOnline: { type: Boolean, default: false },
    currentLocation: {
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
        timestamp: { type: Date, default: null },
        accuracy: { type: Number, default: null },
        speed: { type: Number, default: null },
        heading: { type: Number, default: null },
    },
    lastLocationUpdate: { type: Date, default: null },
    trackingStartedAt: { type: Date, default: null },
}, { timestamps: true });
RiderProfileSchema.index({ deliveryAreas: 1, isActive: 1 });
RiderProfileSchema.index({ isOnline: 1 });
const RiderProfile = mongoose_1.default.model("RiderProfile", RiderProfileSchema);
exports.default = RiderProfile;
