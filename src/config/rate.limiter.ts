import { Request } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { RATE_LIMIT_WHITELIST } from "./env";

const whitelistedIPs = new Set(
  RATE_LIMIT_WHITELIST.split(",")
    .map((ip) => ip.trim())
    .filter(Boolean),
);

const isWhitelisted = (req: Request): boolean => {
  const ip = req.ip ?? "";
  return whitelistedIPs.size > 0 && whitelistedIPs.has(ip);
};

const SSE_PATHS = new Set(["/api/notifications/stream"]);

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  skip: (req: Request) =>
    isWhitelisted(req) || SSE_PATHS.has(req.originalUrl.split("?")[0]),
  keyGenerator: (req: Request) => {
    return req.cookies?.accessToken || ipKeyGenerator(req.ip ?? "");
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: isWhitelisted,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts, please try again later.",
  },
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: isWhitelisted,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many upload requests, please try again later." },
});

export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skip: isWhitelisted,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many payment requests, please try again later." },
});
