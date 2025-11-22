import mongoose from "mongoose";
import { UserRole } from "./src/modules/user/types/user.types";

declare global {
  namespace Express {
    interface Request {
      userId?: mongoose.Types.ObjectId;
      sessionId?: mongoose.Types.ObjectId;
      role?: UserRole;
    }
  }
}
export {};
