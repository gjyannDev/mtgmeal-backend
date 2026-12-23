const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;

  if (value === undefined) {
    throw Error(`Missing String environment variable for ${key}`);
  }

  return value;
};

export const NODE_ENV = getEnv("NODE_ENV", "development");
export const PORT = getEnv("PORT", "3000");
export const MONGO_URL = getEnv("MONGO_URL");
export const APP_ORIGIN =
  process.env.NODE_ENV === "production"
    ? getEnv("APP_ORIGIN") // must be https://yourdomain.com (comma-separated for multiple)
    : getEnv("APP_ORIGIN", "http://localhost:5173"); // comma-separated origins allowed in dev too
export const JWT_SECRET = getEnv("JWT_SECRET");
export const JWT_REFRESH_SECRET = getEnv("JWT_REFRESH_SECRET");
export const RESEND_API_KEY = getEnv("RESEND_API_KEY");
// Production sender. Must use a domain verified in Resend; resend.dev only delivers to your own Resend account email.
export const EMAIL_FROM = getEnv(
  "EMAIL_FROM",
  "MTG Meal <onboarding@resend.dev>",
);
// Sends every email to Resend's test inbox (always on in development). For demos without a verified domain.
export const EMAIL_TEST_MODE =
  NODE_ENV === "development" || getEnv("EMAIL_TEST_MODE", "false") === "true";
export const PAYMONGO_SECRET_KEY = getEnv("PAYMONGO_SECRET_KEY");
export const PAYMONGO_WEBHOOK_SECRET_KEY = getEnv(
  "PAYMONGO_WEBHOOK_SECRET_KEY",
);
export const LOG_LEVEL = getEnv("LOG_LEVEL");
export const QR_CODE_JWT_SECRET = getEnv("QR_CODE_JWT_SECRET");
export const GEMINI_API_KEY = getEnv("GEMINI_API_KEY");
export const GEMINI_MODEL = getEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
export const CLOUDINARY_CLOUD_NAME = getEnv("CLOUDINARY_CLOUD_NAME");
export const CLOUDINARY_API_KEY = getEnv("CLOUDINARY_API_KEY");
export const CLOUDINARY_SECRET_KEY = getEnv("CLOUDINARY_SECRET_KEY");
// Comma-separated list of IPs to bypass rate limiting (e.g. for security testing)
export const RATE_LIMIT_WHITELIST = getEnv("RATE_LIMIT_WHITELIST", "");
