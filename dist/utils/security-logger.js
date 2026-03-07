"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.securityLogger = void 0;
exports.logFailedLogin = logFailedLogin;
exports.logRoleViolation = logRoleViolation;
exports.logWebhookFailure = logWebhookFailure;
exports.logSessionRevoked = logSessionRevoked;
exports.logPasswordReset = logPasswordReset;
const winston_1 = require("winston");
const env_1 = require("../config/env");
/**
 * Security-specific logger for audit events.
 * Logs authentication failures, role violations, webhook issues,
 * rate limit hits, and other security-relevant events.
 */
exports.securityLogger = (0, winston_1.createLogger)({
    level: "info",
    format: winston_1.format.combine(winston_1.format.timestamp(), winston_1.format.errors({ stack: true }), winston_1.format.json()),
    defaultMeta: { service: "mtgmeal-security" },
    transports: [
        new winston_1.transports.Console({
            format: env_1.NODE_ENV === "development"
                ? winston_1.format.combine(winston_1.format.colorize(), winston_1.format.simple())
                : winston_1.format.json(),
        }),
    ],
});
function logFailedLogin(email, reason, ip) {
    exports.securityLogger.warn("Failed login attempt", {
        event: "AUTH_FAILED_LOGIN",
        email,
        reason,
        ip,
    });
}
function logRoleViolation(userId, role, attemptedResource) {
    exports.securityLogger.warn("Role-based access denied", {
        event: "AUTH_ROLE_VIOLATION",
        userId,
        role,
        attemptedResource,
    });
}
function logWebhookFailure(reason, ip) {
    exports.securityLogger.warn("Webhook signature verification failed", {
        event: "WEBHOOK_SIGNATURE_FAILED",
        reason,
        ip,
    });
}
function logSessionRevoked(sessionId, userId) {
    exports.securityLogger.info("Session revoked or expired", {
        event: "SESSION_REVOKED",
        sessionId,
        userId,
    });
}
function logPasswordReset(email, method) {
    exports.securityLogger.info("Password reset", {
        event: "AUTH_PASSWORD_RESET",
        email,
        method,
    });
}
