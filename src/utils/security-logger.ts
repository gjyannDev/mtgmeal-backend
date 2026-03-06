import { createLogger, format, transports } from "winston";
import { NODE_ENV } from "@/config/env";

/**
 * Security-specific logger for audit events.
 * Logs authentication failures, role violations, webhook issues,
 * rate limit hits, and other security-relevant events.
 */
export const securityLogger = createLogger({
  level: "info",
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.json(),
  ),
  defaultMeta: { service: "mtgmeal-security" },
  transports: [
    new transports.Console({
      format:
        NODE_ENV === "development"
          ? format.combine(format.colorize(), format.simple())
          : format.json(),
    }),
  ],
});

export function logFailedLogin(email: string, reason: string, ip?: string) {
  securityLogger.warn("Failed login attempt", {
    event: "AUTH_FAILED_LOGIN",
    email,
    reason,
    ip,
  });
}

export function logRoleViolation(
  userId: string,
  role: string,
  attemptedResource: string,
) {
  securityLogger.warn("Role-based access denied", {
    event: "AUTH_ROLE_VIOLATION",
    userId,
    role,
    attemptedResource,
  });
}

export function logWebhookFailure(reason: string, ip?: string) {
  securityLogger.warn("Webhook signature verification failed", {
    event: "WEBHOOK_SIGNATURE_FAILED",
    reason,
    ip,
  });
}

export function logSessionRevoked(sessionId: string, userId?: string) {
  securityLogger.info("Session revoked or expired", {
    event: "SESSION_REVOKED",
    sessionId,
    userId,
  });
}

export function logPasswordReset(email: string, method: string) {
  securityLogger.info("Password reset", {
    event: "AUTH_PASSWORD_RESET",
    email,
    method,
  });
}
