import mongoose from "mongoose";
import { UserRole } from "../../user/types/user.types";
import {
  IPendingSignupDocument,
  IPendingSignupModel,
} from "../types/auth.types";

const pendingSignupSchema = new mongoose.Schema<
  IPendingSignupDocument,
  IPendingSignupModel
>({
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
    enum: Object.values(UserRole),
    default: UserRole.Customer,
  },
  createdAt: { type: Date, required: true, default: Date.now },
  expiresAt: { type: Date, required: true },
});

// TTL index — MongoDB will auto-delete expired documents
pendingSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PendingSignupModel = mongoose.model<
  IPendingSignupDocument,
  IPendingSignupModel
>("PendingSignup", pendingSignupSchema, "pending_signups");

export default PendingSignupModel;
