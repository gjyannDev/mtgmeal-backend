"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WelcomeSubscriptionTemplate = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@react-email/components");
const WelcomeSubscriptionTemplate = ({ customerName, subscriptionType, startDate, endDate, deliveryWindow, mealsPerDay, }) => ((0, jsx_runtime_1.jsxs)(components_1.Html, { children: [(0, jsx_runtime_1.jsx)(components_1.Head, {}), (0, jsx_runtime_1.jsx)(components_1.Preview, { children: "Welcome to MTG Meal! Your subscription is now active \uD83C\uDF89" }), (0, jsx_runtime_1.jsx)(components_1.Body, { style: main, children: (0, jsx_runtime_1.jsxs)(components_1.Container, { style: container, children: [(0, jsx_runtime_1.jsx)(components_1.Heading, { style: heading, children: "Welcome to MTG Meal! \uD83C\uDF89" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: paragraph, children: ["Hi ", customerName, ","] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Thank you for subscribing to MTG Meal! We're thrilled to have you on board. Get ready to enjoy delicious, healthy meals delivered right to your doorstep." }), (0, jsx_runtime_1.jsxs)(components_1.Section, { style: infoBox, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { style: infoTitle, children: "Your Subscription Details" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Plan:" }), " ", subscriptionType] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Start Date:" }), " ", startDate] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "End Date:" }), " ", endDate] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Delivery Window:" }), " ", deliveryWindow] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { style: infoText, children: [(0, jsx_runtime_1.jsx)("strong", { children: "Meals Per Day:" }), " ", mealsPerDay] })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: paragraph, children: "Your first delivery is on the way! Make sure someone is available to receive your meals during your selected delivery window." }), (0, jsx_runtime_1.jsx)(components_1.Section, { style: buttonContainer, children: (0, jsx_runtime_1.jsx)(components_1.Button, { style: button, href: "https://mtgmeal.com/dashboard", children: "View Your Dashboard" }) }), (0, jsx_runtime_1.jsx)(components_1.Hr, { style: hr }), (0, jsx_runtime_1.jsx)(components_1.Text, { style: footer, children: "If you have any questions, our support team is always here to help. Enjoy your meals!" })] }) })] }));
exports.WelcomeSubscriptionTemplate = WelcomeSubscriptionTemplate;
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
    color: "#16a34a",
    margin: "0 0 24px",
};
const paragraph = {
    fontSize: "16px",
    lineHeight: "26px",
    color: "#4b5563",
    margin: "0 0 16px",
};
const infoBox = {
    backgroundColor: "#f0fdf4",
    borderRadius: "8px",
    padding: "16px",
    margin: "24px 0",
    borderLeft: "4px solid #16a34a",
};
const infoTitle = {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#166534",
    margin: "0 0 12px",
};
const infoText = {
    fontSize: "14px",
    color: "#166534",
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
exports.default = exports.WelcomeSubscriptionTemplate;
