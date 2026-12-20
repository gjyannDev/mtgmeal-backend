import { CookieOptions } from "express";
import { SetAuthCookiesParams } from "../modules/auth/types/auth.types";
import { fifteenMinutesFromNow, thirtyDaysFromNow } from "./date.utils";

const isProduction = process.env.NODE_ENV === "production";

// Production: frontend (Vercel) and backend (Render) are on different sites,
// so cookies must be SameSite=None (which browsers only accept with Secure).
// Dev: localhost:5173 -> localhost:3000 is same-site, so Strict works.
const defaults: CookieOptions = {
  sameSite: isProduction ? "none" : "strict",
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
  path: "/api/auth/refresh",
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
