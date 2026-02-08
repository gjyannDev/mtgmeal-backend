"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../constants/httpStatusCode");
const jwt_utils_1 = require("../modules/auth/utils/jwt.utils");
const appAssert_utils_1 = __importDefault(require("../utils/appAssert.utils"));
function getBearerToken(req) {
    const h = req.headers?.authorization;
    return h && h.startsWith("Bearer ") ? h.slice(7) : undefined;
}
const authenticate = (req, res, next) => {
    const access_token = req.cookies?.accessToken || getBearerToken(req);
    (0, appAssert_utils_1.default)(access_token, httpStatusCode_1.UNAUTHORIZED, "Not authorized", "AUTH_INVALID_ACCESS_TOKEN" /* AppErrorCode.InvalidAccessToken */);
    const { error, payload } = (0, jwt_utils_1.verifyToken)(access_token, jwt_utils_1.accessTokenSignOptions.secret);
    (0, appAssert_utils_1.default)(payload, httpStatusCode_1.UNAUTHORIZED, error === "jwt expired" ? "Token expired" : "Invalid token", "AUTH_INVALID_ACCESS_TOKEN" /* AppErrorCode.InvalidAccessToken */);
    req.userId = payload.userId;
    req.sessionId = payload.sessionId;
    req.role = payload.role;
    next();
};
exports.default = authenticate;
