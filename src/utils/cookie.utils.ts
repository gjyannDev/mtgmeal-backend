import { CookieOptions } from "express";
import { SetAuthCookiesParams } from "../modules/auth/types/auth.types";
import { fifteenMinutesFromNow, thirtyDaysFromNow } from "./date.utils";

const isProduction = process.env.NODE_ENV === "production";

const defaults: CookieOptions = {
  sameSite: isProduction ? "none" : "lax",
  httpOnly: true,
  secure: isProduction,
};

export const getAccessTokenCookieOptions = (): CookieOptions => ({
  ...defaults,
  expires: fifteenMinutesFromNow(),
  path: "/",
});

export const getRefreshTokenCookieOptions = (): CookieOptions => ({
  ...defaults,
  expires: thirtyDaysFromNow(),
  path: "/auth/refresh",
});

export const setAuthCookies = (params: SetAuthCookiesParams) => {
  return params.res
    .cookie("accessToken", params.access_token, getAccessTokenCookieOptions())
    .cookie(
      "refreshToken",
      params.refresh_token,
      getRefreshTokenCookieOptions()
    );
};
