import mongoose, { Document } from "mongoose";
import { IVerfication, VerificationCodeType } from "../types/user.types";

const verificationCodeSchema = new mongoose.Schema<IVerfication>({
  userId: {
    ref: "User",
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  type: { type: String, required: true },
  createdAt: { type: Date, required: true, default: Date.now },
  expiresAt: { type: Date, required: true },
});

const VerificationCodeModel = mongoose.model<IVerfication>(
  "VerificationCode",
  verificationCodeSchema,
  "verification_codes"
);

export default VerificationCodeModel;
