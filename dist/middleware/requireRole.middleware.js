"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = void 0;
const httpStatusCode_1 = require("../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../utils/appAssert.utils"));
const security_logger_1 = require("../utils/security-logger");
const requireRole = (...allowedRoles) => (req, res, next) => {
    const role = req?.role;
    if (!role || !allowedRoles.includes(role)) {
        (0, security_logger_1.logRoleViolation)(req.userId?.toString() ?? "unknown", role ?? "none", req.originalUrl);
    }
    (0, appAssert_utils_1.default)(role && allowedRoles.includes(role), httpStatusCode_1.FORBIDDEN, "Forbidden: insufficient permissions", "INSUFFICIENT_PERMISSION" /* AppErrorCode.ForbiddenResource */);
    next();
};
exports.requireRole = requireRole;
