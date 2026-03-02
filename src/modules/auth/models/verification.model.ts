import mongoose from "mongoose";
import {
  IVerificationCodeDocument,
  IVerificationCodeModel,
} from "../types/auth.types";

const verificationCodeSchema = new mongoose.Schema<
  IVerificationCodeDocument,
  IVerificationCodeModel
>({
  userId: {
    ref: "User",
    type: mongoose.Schema.Types.ObjectId,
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

const VerificationCodeModel = mongoose.model<
  IVerificationCodeDocument,
  IVerificationCodeModel
>("VerificationCode", verificationCodeSchema, "verification_codes");

export default VerificationCodeModel;
