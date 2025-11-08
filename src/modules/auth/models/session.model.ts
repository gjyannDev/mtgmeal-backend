import mongoose from "mongoose";
import { thirtyDaysFromNow } from "../../../utils/date.utils";
import { ISession } from "../types/auth.types";

const sessionSchema = new mongoose.Schema<ISession>({
  userId: {
    ref: "User",
    type: mongoose.Schema.Types.ObjectId,
    index: true,
  },
  userAgent: { type: String },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
    default: thirtyDaysFromNow,
  },
});

const SessionModel = mongoose.model<ISession>("Session", sessionSchema);

export default SessionModel;
