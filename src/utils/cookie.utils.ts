import { CookieOptions } from "express";
import { SetAuthCookiesParams } from "../modules/auth/types/auth.types";
import { fifteenMinutesFromNow, thirtyDaysFromNow } from "./date.utils";

const secure = process.env.NODE_ENV !== "development";

const defaults: CookieOptions = {
  sameSite: "strict",
  httpOnly: true,
  secure: secure,
};

export const getAccessTokenCookieOptions = (): CookieOptions => ({
  ...defaults,
  expires: fifteenMinutesFromNow(),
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
