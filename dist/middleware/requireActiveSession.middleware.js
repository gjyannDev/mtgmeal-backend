"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../constants/httpStatusCode");
const session_model_1 = __importDefault(require("../modules/auth/models/session.model"));
const appAssert_utils_1 = __importDefault(require("../utils/appAssert.utils"));
const security_logger_1 = require("../utils/security-logger");
/**
 * Middleware that verifies the user's session still exists in the DB.
 * Use on sensitive write operations (password changes, payments, etc.)
 * to support immediate session revocation.
 *
 * Must be used AFTER the `authenticate` middleware (requires req.sessionId).
 */
const requireActiveSession = async (req, _res, next) => {
    const sessionId = req.sessionId;
    (0, appAssert_utils_1.default)(sessionId, httpStatusCode_1.UNAUTHORIZED, "Session not found", "AUTH_INVALID_ACCESS_TOKEN" /* AppErrorCode.InvalidAccessToken */);
    const session = await session_model_1.default.exists({
        _id: sessionId,
        expiresAt: { $gt: new Date() },
    });
    if (!session) {
        (0, security_logger_1.logSessionRevoked)(sessionId.toString(), req.userId?.toString());
    }
    (0, appAssert_utils_1.default)(session, httpStatusCode_1.UNAUTHORIZED, "Session expired or revoked", "AUTH_INVALID_ACCESS_TOKEN" /* AppErrorCode.InvalidAccessToken */);
    next();
};
exports.default = requireActiveSession;
