import { RequestHandler } from "express";
import AppErrorCode from "../constants/appErrorCode";
import { UNAUTHORIZED } from "../constants/httpStatusCode";
import {
  accessTokenSignOptions,
  verifyToken,
} from "../modules/auth/utils/jwt.utils";
import appAssert from "../utils/appAssert.utils";

function getBearerToken(req: any) {
  const h = req.headers?.authorization;
  return h && h.startsWith("Bearer ") ? h.slice(7) : undefined;
}

const authenticate: RequestHandler = (req, res, next) => {
  const access_token =
    (req.cookies?.accessToken as string | undefined) || getBearerToken(req);
  appAssert(
    access_token,
    UNAUTHORIZED,
    "Not authorized",
    AppErrorCode.InvalidAccessToken
  );

  const { error, payload } = verifyToken(
    access_token,
    accessTokenSignOptions.secret
  );
  appAssert(
    payload,
    UNAUTHORIZED,
    error === "jwt expired" ? "Token expired" : "Invalid token",
    AppErrorCode.InvalidAccessToken
  );

  req.userId = payload.userId;
  req.sessionId = payload.sessionId;
  req.role = payload.role;

  next();
};

export default authenticate;
