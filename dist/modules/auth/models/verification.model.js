"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const verificationCodeSchema = new mongoose_1.default.Schema({
    userId: {
        ref: "User",
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    type: { type: String, required: true },
    code: { type: String, default: null },
    attempts: { type: Number, default: 0 },
    createdAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
});
// TTL index — MongoDB will auto-delete expired documents
verificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const VerificationCodeModel = mongoose_1.default.model("VerificationCode", verificationCodeSchema, "verification_codes");
exports.default = VerificationCodeModel;
