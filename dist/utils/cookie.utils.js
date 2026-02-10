"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setAuthCookies = exports.getRefreshTokenCookieOptions = exports.getAccessTokenCookieOptions = void 0;
const date_utils_1 = require("./date.utils");
const isProduction = process.env.NODE_ENV === "production";
const defaults = {
    sameSite: "strict",
    httpOnly: true,
    secure: isProduction,
};
const getAccessTokenCookieOptions = () => ({
    ...defaults,
    expires: (0, date_utils_1.fifteenMinutesFromNow)(),
    path: "/",
});
exports.getAccessTokenCookieOptions = getAccessTokenCookieOptions;
const getRefreshTokenCookieOptions = () => ({
    ...defaults,
    expires: (0, date_utils_1.thirtyDaysFromNow)(),
    path: "/api/auth/refresh",
});
exports.getRefreshTokenCookieOptions = getRefreshTokenCookieOptions;
const setAuthCookies = (params) => {
    return params.res
        .cookie("accessToken", params.access_token, (0, exports.getAccessTokenCookieOptions)())
        .cookie("refreshToken", params.refresh_token, (0, exports.getRefreshTokenCookieOptions)());
};
exports.setAuthCookies = setAuthCookies;
