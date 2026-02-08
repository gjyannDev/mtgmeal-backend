"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = void 0;
const env_1 = require("../../../config/env");
const resend_1 = __importDefault(require("../../../config/resend"));
const getFromEmail = () => env_1.NODE_ENV === "development" ? "onboarding@resend.dev" : "";
const getToEmail = (to) => env_1.NODE_ENV === "development" ? "delivered@resend.dev" : to;
const sendEmail = async (params) => {
    return await resend_1.default.emails.send({
        from: getFromEmail(),
        to: getToEmail(params.to),
        subject: params.subject,
        text: params.text,
        html: params.html,
    });
};
exports.sendEmail = sendEmail;
