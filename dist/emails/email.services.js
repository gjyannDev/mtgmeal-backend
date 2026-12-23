"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmailWithReact = exports.sendEmail = void 0;
const resend_1 = __importDefault(require("../config/resend"));
const env_1 = require("../config/env");
const logs_utils_1 = require("../utils/logs.utils");
const getFromEmail = () => env_1.EMAIL_TEST_MODE ? "onboarding@resend.dev" : env_1.EMAIL_FROM;
const getToEmail = (to) => env_1.EMAIL_TEST_MODE ? "delivered@resend.dev" : to;
/**
 * Send email with HTML content
 */
const sendEmail = async ({ to, subject, html, text, }) => {
    try {
        const result = await resend_1.default.emails.send({
            from: getFromEmail(),
            to: getToEmail(to),
            subject,
            html,
            text: text || "",
        });
        // Resend returns API errors instead of throwing them
        if (result.error) {
            logs_utils_1.logger.error(`Failed to send email to ${to}: ${result.error.message}`);
        }
        else {
            logs_utils_1.logger.info(`Email sent successfully to ${to}: ${subject}`);
        }
        return result;
    }
    catch (error) {
        logs_utils_1.logger.error(`Failed to send email to ${to}: ${error.message}`);
        throw error;
    }
};
exports.sendEmail = sendEmail;
/**
 * Send email with React Email component
 * This is compatible with @react-email/components
 */
const sendEmailWithReact = async ({ to, subject, react, }) => {
    try {
        const result = await resend_1.default.emails.send({
            from: getFromEmail(),
            to: getToEmail(to),
            subject,
            react,
        });
        // Resend returns API errors instead of throwing them
        if (result.error) {
            logs_utils_1.logger.error(`Failed to send React email to ${to}: ${result.error.message}`);
        }
        else {
            logs_utils_1.logger.info(`React email sent successfully to ${to}: ${subject}`);
        }
        return result;
    }
    catch (error) {
        logs_utils_1.logger.error(`Failed to send React email to ${to}: ${error.message}`);
        throw error;
    }
};
exports.sendEmailWithReact = sendEmailWithReact;
exports.default = {
    sendEmail: exports.sendEmail,
    sendEmailWithReact: exports.sendEmailWithReact,
};
