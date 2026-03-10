"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentLimiter = exports.uploadLimiter = exports.authLimiter = exports.globalLimiter = void 0;
const express_rate_limit_1 = __importStar(require("express-rate-limit"));
const env_1 = require("./env");
const whitelistedIPs = new Set(env_1.RATE_LIMIT_WHITELIST.split(",")
    .map((ip) => ip.trim())
    .filter(Boolean));
const isWhitelisted = (req) => {
    const ip = req.ip ?? "";
    return whitelistedIPs.size > 0 && whitelistedIPs.has(ip);
};
const SSE_PATHS = new Set(["/api/notifications/stream"]);
exports.globalLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 500,
    skip: (req) => isWhitelisted(req) || SSE_PATHS.has(req.originalUrl.split("?")[0]),
    keyGenerator: (req) => {
        return req.cookies?.accessToken || (0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "");
    },
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
});
exports.authLimiter = (0, express_rate_limit_1.default)({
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
exports.uploadLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 20,
    skip: isWhitelisted,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many upload requests, please try again later." },
});
exports.paymentLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 30,
    skip: isWhitelisted,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many payment requests, please try again later." },
});
