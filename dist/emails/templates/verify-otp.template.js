"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerifyOTPTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const VerifyOTPTemplate = ({ customerName, otpCode, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsxs)(components_1.Preview, { children: ["Your MTG Meal verification code: ", otpCode] }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Verify Your Email Address" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Welcome to MTG Meal! Use the verification code below to complete your sign up. Enter this code on the signup page." }), (0, jsx_runtime_1.jsx)(components_1.Section, { style: codeContainer, children: (0, jsx_runtime_1.jsx)(components_1.Text, { style: codeText, children: otpCode }) }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["This code expires in ", (0, jsx_runtime_1.jsx)("strong", { children: "15 minutes" }), "."] }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "If you didn't create an account with MTG Meal, you can safely ignore this email. No account will be created." })] }) })] }));
exports.VerifyOTPTemplate = VerifyOTPTemplate;
// Styles
const main = {
    backgroundColor: "#f6f9fc",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};
const container = {
    backgroundColor: "#ffffff",
    margin: "0 auto",
    padding: "40px 20px",
    maxWidth: "560px",
    borderRadius: "8px",
};
const heading = {
    fontSize: "24px",
    fontWeight: "bold",
    textAlign: "center",
    color: "#1f2937",
    margin: "0 0 24px",
};
const paragraph = {
    fontSize: "16px",
    lineHeight: "26px",
    color: "#4b5563",
    margin: "0 0 16px",
};
const codeContainer = {
    textAlign: "center",
    margin: "32px 0",
    padding: "24px",
    backgroundColor: "#f3f4f6",
    borderRadius: "8px",
};
const codeText = {
    fontSize: "36px",
    fontWeight: "bold",
    letterSpacing: "8px",
    color: "#1f2937",
    fontFamily: '"Courier New", monospace',
    margin: "0",
};
const hr = {
    borderColor: "#e5e7eb",
    margin: "32px 0",
};
const footer = {
    fontSize: "14px",
    color: "#6b7280",
    margin: "0",
};
exports.default = exports.VerifyOTPTemplate;
