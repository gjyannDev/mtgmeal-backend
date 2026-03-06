import { RequestHandler } from "express";
import AppErrorCode from "../constants/appErrorCode";
import { UNAUTHORIZED } from "../constants/httpStatusCode";
import SessionModel from "../modules/auth/models/session.model";
import appAssert from "../utils/appAssert.utils";
import { logSessionRevoked } from "../utils/security-logger";

/**
 * Middleware that verifies the user's session still exists in the DB.
 * Use on sensitive write operations (password changes, payments, etc.)
 * to support immediate session revocation.
 *
 * Must be used AFTER the `authenticate` middleware (requires req.sessionId).
 */
const requireActiveSession: RequestHandler = async (req, _res, next) => {
  const sessionId = req.sessionId;
  appAssert(
    sessionId,
    UNAUTHORIZED,
    "Session not found",
    AppErrorCode.InvalidAccessToken,
  );

  const session = await SessionModel.exists({
    _id: sessionId,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    logSessionRevoked(sessionId.toString(), req.userId?.toString());
  }

  appAssert(
    session,
    UNAUTHORIZED,
    "Session expired or revoked",
    AppErrorCode.InvalidAccessToken,
  );

  next();
};

export default requireActiveSession;
