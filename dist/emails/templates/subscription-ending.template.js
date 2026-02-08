"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionEndingTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const SubscriptionEndingTemplate = ({ customerName, subscriptionType, endDate, daysRemaining, renewUrl, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsxs)(components_1.Preview, { children: ["Your ", subscriptionType, " subscription is ending in ", String(daysRemaining), " ", "days"] }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Subscription Ending Soon" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Your ", (0, jsx_runtime_1.jsx)("strong", { children: subscriptionType }), " subscription is ending soon. We wanted to give you a heads up so you don't miss any delicious meals!"] }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: infoBox, children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Plan:" }), " ", subscriptionType] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "End Date:" }), " ", endDate] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Days Remaining:" }), " ", daysRemaining, " day", daysRemaining !== 1 ? "s" : ""] })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Don't let your healthy eating streak end! Renew your subscription now to continue enjoying our nutritious and delicious meals." }), (0, jsx_runtime_1.jsx)(components_1.Section, { style: buttonContainer, children: (0, jsx_runtime_1.jsx)(components_1.Button, { style: button, href: renewUrl, children: "Renew Subscription" }) }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "If you have any questions, feel free to contact our support team." })] }) })] }));
exports.SubscriptionEndingTemplate = SubscriptionEndingTemplate;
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
    color: "#f59e0b",
    margin: "0 0 24px",
};
const paragraph = {
    fontSize: "16px",
    lineHeight: "26px",
    color: "#4b5563",
    margin: "0 0 16px",
};
const infoBox = {
    backgroundColor: "#fef3c7",
    borderRadius: "8px",
    padding: "16px",
    margin: "24px 0",
};
const infoText = {
    fontSize: "14px",
    color: "#92400e",
    margin: "4px 0",
};
const buttonContainer = {
    textAlign: "center",
    margin: "32px 0",
};
const button = {
    backgroundColor: "#16a34a",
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
exports.default = exports.SubscriptionEndingTemplate;
