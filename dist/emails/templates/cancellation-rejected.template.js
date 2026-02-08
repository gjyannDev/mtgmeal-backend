"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CancellationRejectedTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const CancellationRejectedTemplate = ({ customerName, subscriptionType, reason, contactUrl, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsx)(components_1.Preview, { children: "Update on your cancellation request" }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Cancellation Request Update" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["We've reviewed your cancellation request for your", " ", (0, jsx_runtime_1.jsx)("strong", { children: subscriptionType }), " subscription. Unfortunately, we were unable to approve it at this time."] }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: infoBox, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { style: infoTitle, children: "Reason" }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: infoText, children: reason })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Your subscription remains active. If you believe this decision was made in error or would like to discuss further, please don't hesitate to contact our support team." }), (0, jsx_runtime_1.jsx)(components_1.Section, { style: buttonContainer, children: (0, jsx_runtime_1.jsx)(components_1.Button, { style: button, href: contactUrl, children: "Contact Support" }) }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "We're here to help and want to make sure you have the best experience possible." })] }) })] }));
exports.CancellationRejectedTemplate = CancellationRejectedTemplate;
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
    fontSize: "14px",
    fontWeight: "bold",
    color: "#991b1b",
    margin: "0 0 8px",
};
const infoText = {
    fontSize: "14px",
    color: "#7f1d1d",
    margin: "0",
};
const buttonContainer = {
    textAlign: "center",
    margin: "32px 0",
};
const button = {
    backgroundColor: "#2563eb",
    borderRadius: "8px",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "bold",
    textDecoration: "none",
    textAlign: "center",
    padding: "12px 24px",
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
exports.default = exports.CancellationRejectedTemplate;
