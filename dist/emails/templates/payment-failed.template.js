"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentFailedTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const formatAmount = (amount, currency) => {
    if (amount == null)
        return null;
    // PayMongo amounts are in centavos
    const value = (amount / 100).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    const symbol = currency?.toUpperCase() === "USD" ? "$" : "₱";
    return `${symbol}${value}`;
};
const PaymentFailedTemplate = ({ customerName, failedMessage, amount, currency, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsx)(components_1.Preview, { children: "Your payment could not be processed" }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Payment Failed" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Unfortunately, we were unable to process your recent payment. Please review the details below and try again." }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: infoBox, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { style: infoTitle, children: "Payment Details" }), amount != null && ((0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Amount:" }), " ", formatAmount(amount, currency)] })), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Reason:" }), " ", failedMessage] })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "This could happen due to insufficient funds, an expired card, or a temporary issue with your payment provider. Please try the following:" }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: stepsBox, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { style: stepText, children: "1. Verify your payment method has sufficient funds" }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: stepText, children: "2. Check that your card details are up to date" }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: stepText, children: "3. Try again using a different payment method" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "If the problem persists, please don't hesitate to contact our support team and we'll be happy to assist you." }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "Thank you for choosing MTG Meal. We're here to help!" })] }) })] }));
exports.PaymentFailedTemplate = PaymentFailedTemplate;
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
    color: "#dc2626",
    margin: "0 0 24px",
};
const paragraph = {
    fontSize: "16px",
    lineHeight: "26px",
    color: "#4b5563",
    margin: "0 0 16px",
};
const infoBox = {
    backgroundColor: "#fef2f2",
    borderRadius: "8px",
    padding: "16px",
    margin: "24px 0",
    borderLeft: "4px solid #dc2626",
};
const infoTitle = {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#1f2937",
    margin: "0 0 12px",
};
const infoText = {
    fontSize: "14px",
    color: "#4b5563",
    margin: "4px 0",
};
const stepsBox = {
    backgroundColor: "#f3f4f6",
    borderRadius: "8px",
    padding: "16px",
    margin: "16px 0",
};
const stepText = {
    fontSize: "14px",
    color: "#4b5563",
    margin: "6px 0",
};
const hr = {
    borderColor: "#e5e7eb",
    margin: "32px 0",
};
const footer = {
    fontSize: "14px",
    color: "#6b7280",
    textAlign: "center",
};
exports.default = exports.PaymentFailedTemplate;
