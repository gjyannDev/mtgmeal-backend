import { RequestHandler } from "express";
import AppErrorCode from "../constants/appErrorCode";
import { FORBIDDEN } from "../constants/httpStatusCode";
import { UserRole } from "../modules/user/types/user.types";
import appAssert from "../utils/appAssert.utils";

export const requireRole =
  (...allowedRoles: UserRole[]): RequestHandler =>
  (req, res, next) => {
    const role = req?.role;

    appAssert(
      role && allowedRoles.includes(role),
      FORBIDDEN,
      "Forbidden: insufficient permissions",
      AppErrorCode.ForbiddenResource
    );

    next();
  };
