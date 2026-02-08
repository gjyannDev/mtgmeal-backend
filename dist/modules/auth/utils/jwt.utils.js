"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearAuthCookies = exports.verifyTokenByRole = exports.verifyToken = exports.signRefreshToken = exports.signAccessToken = exports.refreshTokenSignOptions = exports.accessTokenSignOptions = exports.REFRESH_PATH = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../../config/env");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
exports.REFRESH_PATH = "/auth/refresh";
exports.accessTokenSignOptions = {
    expiresIn: "15m",
    secret: env_1.JWT_SECRET,
};
exports.refreshTokenSignOptions = {
    expiresIn: "30d",
    secret: env_1.JWT_REFRESH_SECRET,
};
const signAccessToken = (payload, options = exports.accessTokenSignOptions) => {
    const { secret, ...accessSignOpts } = options;
    return jsonwebtoken_1.default.sign(payload, secret, {
        issuer: "mtgmeal-api",
        audience: payload.role,
        ...accessSignOpts,
    });
};
exports.signAccessToken = signAccessToken;
const signRefreshToken = (payload, options = exports.refreshTokenSignOptions) => {
    const { secret, ...refreshSignOpts } = options;
    return jsonwebtoken_1.default.sign(payload, secret, {
        issuer: "mtgmeal-api",
        audience: "mtgmeal-refresh",
        ...refreshSignOpts,
    });
};
exports.signRefreshToken = signRefreshToken;
const verifyToken = (token, secret, options) => {
    const { ...verifyOpts } = options || {};
    try {
        const payload = jsonwebtoken_1.default.verify(token, secret, {
            issuer: "mtgmeal-api",
            ...verifyOpts,
        });
        return {
            payload,
        };
    }
    catch (error) {
        return {
            error: error.message,
        };
    }
};
exports.verifyToken = verifyToken;
const verifyTokenByRole = (token, role, options) => {
    const { secret = env_1.JWT_SECRET, ...verifyOpts } = options || {};
    const decoded = (0, exports.verifyToken)(token, secret, {
        audience: role,
        ...verifyOpts,
    });
    (0, appAssert_utils_1.default)(decoded.role !== role, httpStatusCode_1.UNAUTHORIZED, "Invalid role in token");
    return decoded;
};
exports.verifyTokenByRole = verifyTokenByRole;
const clearAuthCookies = (res) => res
    .clearCookie("accessToken")
    .clearCookie("refreshToken", { path: exports.REFRESH_PATH });
exports.clearAuthCookies = clearAuthCookies;
