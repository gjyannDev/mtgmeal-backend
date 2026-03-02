import crypto from "crypto";

/**
 * Generate a cryptographically secure random numeric OTP code.
 * Uses Node.js built-in crypto module — no extra dependencies.
 */
export const generateOTP = (length: number = 6): string => {
  const max = Math.pow(10, length);
  const otp = crypto.randomInt(0, max);
  return otp.toString().padStart(length, "0");
};
