"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOTP = void 0;
const crypto_1 = __importDefault(require("crypto"));
/**
 * Generate a cryptographically secure random numeric OTP code.
 * Uses Node.js built-in crypto module — no extra dependencies.
 */
const generateOTP = (length = 6) => {
    const max = Math.pow(10, length);
    const otp = crypto_1.default.randomInt(0, max);
    return otp.toString().padStart(length, "0");
};
exports.generateOTP = generateOTP;
