"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const AdminProfileSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
    },
    fullName: { type: String, required: true },
    phoneNumber: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
AdminProfileSchema.index({ userId: 1 });
const AdminProfile = mongoose_1.default.model("AdminProfile", AdminProfileSchema);
exports.default = AdminProfile;
