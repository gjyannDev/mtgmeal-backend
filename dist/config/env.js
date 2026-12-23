"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RATE_LIMIT_WHITELIST = exports.CLOUDINARY_SECRET_KEY = exports.CLOUDINARY_API_KEY = exports.CLOUDINARY_CLOUD_NAME = exports.GEMINI_MODEL = exports.GEMINI_API_KEY = exports.QR_CODE_JWT_SECRET = exports.LOG_LEVEL = exports.PAYMONGO_WEBHOOK_SECRET_KEY = exports.PAYMONGO_SECRET_KEY = exports.EMAIL_TEST_MODE = exports.EMAIL_FROM = exports.RESEND_API_KEY = exports.JWT_REFRESH_SECRET = exports.JWT_SECRET = exports.APP_ORIGIN = exports.MONGO_URL = exports.PORT = exports.NODE_ENV = void 0;
const getEnv = (key, defaultValue) => {
    const value = process.env[key] || defaultValue;
    if (value === undefined) {
        throw Error(`Missing String environment variable for ${key}`);
    }
    return value;
};
exports.NODE_ENV = getEnv("NODE_ENV", "development");
exports.PORT = getEnv("PORT", "3000");
exports.MONGO_URL = getEnv("MONGO_URL");
exports.APP_ORIGIN = process.env.NODE_ENV === "production"
    ? getEnv("APP_ORIGIN") // must be https://yourdomain.com (comma-separated for multiple)
    : getEnv("APP_ORIGIN", "http://localhost:5173"); // comma-separated origins allowed in dev too
exports.JWT_SECRET = getEnv("JWT_SECRET");
exports.JWT_REFRESH_SECRET = getEnv("JWT_REFRESH_SECRET");
exports.RESEND_API_KEY = getEnv("RESEND_API_KEY");
// Production sender. Must use a domain verified in Resend; resend.dev only delivers to your own Resend account email.
exports.EMAIL_FROM = getEnv("EMAIL_FROM", "MTG Meal <onboarding@resend.dev>");
// Sends every email to Resend's test inbox (always on in development). For demos without a verified domain.
exports.EMAIL_TEST_MODE = exports.NODE_ENV === "development" || getEnv("EMAIL_TEST_MODE", "false") === "true";
exports.PAYMONGO_SECRET_KEY = getEnv("PAYMONGO_SECRET_KEY");
exports.PAYMONGO_WEBHOOK_SECRET_KEY = getEnv("PAYMONGO_WEBHOOK_SECRET_KEY");
exports.LOG_LEVEL = getEnv("LOG_LEVEL");
exports.QR_CODE_JWT_SECRET = getEnv("QR_CODE_JWT_SECRET");
exports.GEMINI_API_KEY = getEnv("GEMINI_API_KEY");
exports.GEMINI_MODEL = getEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
exports.CLOUDINARY_CLOUD_NAME = getEnv("CLOUDINARY_CLOUD_NAME");
exports.CLOUDINARY_API_KEY = getEnv("CLOUDINARY_API_KEY");
exports.CLOUDINARY_SECRET_KEY = getEnv("CLOUDINARY_SECRET_KEY");
// Comma-separated list of IPs to bypass rate limiting (e.g. for security testing)
exports.RATE_LIMIT_WHITELIST = getEnv("RATE_LIMIT_WHITELIST", "");
