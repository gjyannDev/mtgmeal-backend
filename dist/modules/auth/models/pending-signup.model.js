"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const user_types_1 = require("../../user/types/user.types");
const pendingSignupSchema = new mongoose_1.default.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    password: { type: String, required: true },
    role: {
        type: String,
        required: true,
        enum: Object.values(user_types_1.UserRole),
        default: user_types_1.UserRole.Customer,
    },
    createdAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
});
// TTL index — MongoDB will auto-delete expired documents
pendingSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const PendingSignupModel = mongoose_1.default.model("PendingSignup", pendingSignupSchema, "pending_signups");
exports.default = PendingSignupModel;
