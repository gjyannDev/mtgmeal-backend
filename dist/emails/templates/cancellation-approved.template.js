"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CancellationApprovedTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const utils_1 = require("../../utils/utils");
const CancellationApprovedTemplate = ({ customerName, subscriptionType, refundAmount, refundDays, endDate, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsx)(components_1.Preview, { children: "Your cancellation request has been approved" }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Cancellation Approved" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["We've processed your cancellation request for your", " ", (0, jsx_runtime_1.jsx)("strong", { children: subscriptionType }), " subscription. We're sorry to see you go!"] }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: infoBox, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { style: infoTitle, children: "Cancellation Details" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Plan:" }), " ", subscriptionType] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Last Active Day:" }), " ", endDate] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Days Refunded:" }), " ", refundDays, " day", refundDays !== 1 ? "s" : ""] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Refund Amount:" }), " \u20B1", (0, utils_1.formatCurrencyAmount)(refundAmount)] })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Your refund will be processed within 5-7 business days and will be credited back to your original payment method." }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "We hope you enjoyed our service. If you ever want to come back, we'll be here with open arms and delicious meals!" }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "Thank you for being a part of MTG Meal. We hope to see you again soon!" })] }) })] }));
exports.CancellationApprovedTemplate = CancellationApprovedTemplate;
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
const infoBox = {
    backgroundColor: "#f3f4f6",
    borderRadius: "8px",
    padding: "16px",
    margin: "24px 0",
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
const hr = {
    borderColor: "#e5e7eb",
    margin: "32px 0",
};
const footer = {
    fontSize: "14px",
    color: "#6b7280",
    textAlign: "center",
};
exports.default = exports.CancellationApprovedTemplate;
