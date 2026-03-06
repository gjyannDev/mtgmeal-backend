import { RequestHandler } from "express";
import AppErrorCode from "../constants/appErrorCode";
import { FORBIDDEN } from "../constants/httpStatusCode";
import { UserRole } from "../modules/user/types/user.types";
import appAssert from "../utils/appAssert.utils";
import { logRoleViolation } from "../utils/security-logger";

export const requireRole =
  (...allowedRoles: UserRole[]): RequestHandler =>
  (req, res, next) => {
    const role = req?.role;

    if (!role || !allowedRoles.includes(role)) {
      logRoleViolation(
        req.userId?.toString() ?? "unknown",
        role ?? "none",
        req.originalUrl,
      );
    }

    appAssert(
      role && allowedRoles.includes(role),
      FORBIDDEN,
      "Forbidden: insufficient permissions",
      AppErrorCode.ForbiddenResource,
    );

    next();
  };
