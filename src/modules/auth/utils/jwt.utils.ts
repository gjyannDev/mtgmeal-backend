import { Response } from "express";
import jwt, { JwtPayload, SignOptions, VerifyOptions } from "jsonwebtoken";
import { JWT_REFRESH_SECRET, JWT_SECRET } from "../../../config/env";
import { UNAUTHORIZED } from "../../../constants/httpStatusCode";
import { ISession, SignOptionsAndSecret } from "../types/auth.types";
import { IUser, UserRole } from "../../user/types/user.types";
import appAssert from "../../../utils/appAssert.utils";
import {
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
} from "../../../utils/cookie.utils";

// Must match the refresh cookie path in utils/cookie.utils.ts and the route mount (/api/auth)
export const REFRESH_PATH = "/api/auth/refresh";

export type AccessTokenPayload = {
  userId: IUser["userId"];
  sessionId: ISession["userId"];
  role: string;
};

export type RefreshTokenPayload = {
  sessionId: ISession["userId"];
};

export const accessTokenSignOptions: SignOptionsAndSecret = {
  expiresIn: "15m",
  secret: JWT_SECRET,
};

export const refreshTokenSignOptions: SignOptionsAndSecret = {
  expiresIn: "30d",
  secret: JWT_REFRESH_SECRET,
};

export const signAccessToken = (
  payload: AccessTokenPayload,
  options: SignOptionsAndSecret = accessTokenSignOptions
) => {
  const { secret, ...accessSignOpts } = options;

  return jwt.sign(payload, secret, {
    issuer: "mtgmeal-api",
    audience: payload.role,
    ...accessSignOpts,
  });
};

export const signRefreshToken = (
  payload: RefreshTokenPayload,
  options: SignOptionsAndSecret = refreshTokenSignOptions
) => {
  const { secret, ...refreshSignOpts } = options;

  return jwt.sign(payload, secret, {
    issuer: "mtgmeal-api",
    audience: "mtgmeal-refresh",
    ...refreshSignOpts,
  });
};

export const verifyToken = (
  token: string,
  secret: string,
  options?: VerifyOptions
): JwtPayload => {
  const { ...verifyOpts } = options || {};

  try {
    const payload = jwt.verify(token, secret, {
      issuer: "mtgmeal-api",
      ...verifyOpts,
    });

    return {
      payload,
    };
  } catch (error: any) {
    return {
      error: error.message,
    };
  }
};

export const verifyTokenByRole = (
  token: string,
  role: UserRole,
  options?: VerifyOptions & {
    secret: string;
  }
): JwtPayload => {
  const { secret = JWT_SECRET, ...verifyOpts } = options || {};

  const decoded = verifyToken(token, secret, {
    audience: role,
    ...verifyOpts,
  });

  appAssert(decoded.role !== role, UNAUTHORIZED, "Invalid role in token");

  return decoded;
};

// Clear with the same attributes the cookies were set with (path, SameSite,
// Secure), otherwise browsers ignore the clear. Express 5 drops expires here.
export const clearAuthCookies = (res: Response) =>
  res
    .clearCookie("accessToken", getAccessTokenCookieOptions())
    .clearCookie("refreshToken", getRefreshTokenCookieOptions());
