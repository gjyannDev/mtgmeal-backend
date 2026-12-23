"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("./config/env-loader.js");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const rate_limiter_1 = require("./config/rate.limiter");
const auth_rider_routes_1 = __importDefault(require("./modules/auth/routers/auth.rider.routes"));
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const morgan_1 = __importDefault(require("morgan"));
const db_connection_1 = __importDefault(require("./config/db.connection"));
const env_1 = require("./config/env");
const httpStatusCode_1 = require("./constants/httpStatusCode");
const authenticate_middleware_1 = __importDefault(require("./middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("./middleware/requireRole.middleware");
const user_types_1 = require("./modules/user/types/user.types");
const error_middleware_1 = __importDefault(require("./middleware/error.middleware"));
const auth_admin_routes_1 = __importDefault(require("./modules/auth/routers/auth.admin.routes"));
const auth_kitchen_routes_1 = __importDefault(require("./modules/auth/routers/auth.kitchen.routes"));
const auth_routes_1 = __importDefault(require("./modules/auth/routers/auth.routes"));
const inventory_routes_1 = __importDefault(require("./modules/inventory/routers/inventory.routes"));
const meal_plan_routes_1 = __importDefault(require("./modules/meal-plans/routers/meal.plan.routes"));
const order_routes_1 = __importDefault(require("./modules/orders/routers/order.routes"));
const admin_orders_routes_1 = __importDefault(require("./modules/orders/routers/admin-orders.routes"));
const delivery_board_routes_1 = __importDefault(require("./modules/delivery/routers/delivery-board.routes"));
const delivery_label_routes_1 = __importDefault(require("./modules/delivery/routers/delivery-label.routes"));
const payment_webhook_controller_1 = require("./modules/payments/controllers/payment-webhook.controller");
const payment_routes_1 = __importDefault(require("./modules/payments/routers/payment.routes"));
const sales_routes_1 = __importDefault(require("./modules/sales/routers/sales.routes"));
const uploads_routes_1 = __importDefault(require("./modules/uploads/routers/uploads.routes"));
const user_routes_1 = __importDefault(require("./modules/user/routers/user.routes"));
const user_management_routes_1 = __importDefault(require("./modules/user/routers/user-management.routes"));
const customer_feedback_routes_1 = __importDefault(require("./modules/user/routers/customer-feedback.routes"));
const app_settings_routes_1 = __importDefault(require("./modules/user/routers/app-settings.routes"));
require("./queues/jobs");
const agenda_client_1 = __importDefault(require("./queues/agenda.client"));
const logs_utils_1 = require("./utils/logs.utils");
const schedules_1 = require("./queues/schedules");
const notification_routes_1 = __importDefault(require("./modules/notifications/routers/notification.routes"));
const ai_recommendation_routes_1 = __importDefault(require("./modules/ai-recommendation/routers/ai-recommendation.routes"));
const sse_instance_1 = require("./modules/notifications/config/sse.instance");
const app = (0, express_1.default)();
const SHUTDOWN_TIMEOUT_MS = 10000;
// Trust the first proxy (e.g. Nginx) so req.protocol / req.hostname
// reflect the real client values via X-Forwarded-* headers.
if (env_1.NODE_ENV === "production") {
    app.set("trust proxy", true);
}
// ───── Disable X-Powered-By (fixes: Server Leaks X-Powered-By alert) ─────
app.disable("x-powered-by");
let server;
// ───── CORS ─────
const allowedOrigins = env_1.APP_ORIGIN.split(',').map((o) => o.trim());
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow requests with no origin (React Native / mobile apps, Postman, curl)
        if (!origin)
            return callback(null, true);
        if (allowedOrigins.includes(origin))
            return callback(null, true);
        callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
}));
// ───── Security Headers ─────
// Fixes: CSP alerts, X-Powered-By, Anti-clickjacking, X-Content-Type-Options
app.use((0, helmet_1.default)({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            // Fixes: unsafe-eval and unsafe-inline by NOT including them
            scriptSrc: ["'self'"],
            scriptSrcAttr: ["'none'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
            // Fixes: CSP Failure to Define Directive with No Fallback
            formAction: ["'self'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            workerSrc: ["'none'"],
            manifestSrc: ["'self'"],
            upgradeInsecureRequests: [],
        },
    },
    // Fixes: Anti-clickjacking
    frameguard: { action: "deny" },
    // Fixes: X-Content-Type-Options
    noSniff: true,
    // Fixes: Strict Transport Security
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: true,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    // Explicitly hide X-Powered-By via helmet too
    hidePoweredBy: true,
}));
app.use("/api/notifications/stream", (req, res, next) => {
    res.setHeader("X-Accel-Buffering", "no");
    next();
});
// ───── Rate Limiters ─────
app.use("/api/", rate_limiter_1.globalLimiter);
app.use("/api/auth", rate_limiter_1.authLimiter);
app.use("/api/uploads", rate_limiter_1.uploadLimiter);
app.use("/api/payment", rate_limiter_1.paymentLimiter);
app.post("/api/payment/webhooks/paymongo", express_1.default.raw({ type: "application/json" }), payment_webhook_controller_1.paymentWebhookController);
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// ───── Static Routes ─────
app.get("/robots.txt", (req, res) => {
    res.type("text/plain");
    res.send("User-agent: *\nDisallow: /api/\nDisallow: /dash/");
});
app.get("/sitemap.xml", (req, res) => {
    res.type("application/xml");
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`);
});
app.get("/", (req, res) => {
    return res.status(httpStatusCode_1.OK).json({
        status: "Good",
    });
});
const SENSITIVE_FIELDS = [
    "password",
    "confirmPassword",
    "currentPassword",
    "newPassword",
    "token",
    "code",
    "secret",
];
morgan_1.default.token("req-body", (req) => {
    if (req.method === "POST" || req.method === "PUT") {
        if (Buffer.isBuffer(req.body))
            return "<raw buffer>";
        if (req.body && typeof req.body === "object") {
            const sanitized = { ...req.body };
            for (const field of SENSITIVE_FIELDS) {
                if (field in sanitized) {
                    sanitized[field] = "[REDACTED]";
                }
            }
            return JSON.stringify(sanitized);
        }
        return JSON.stringify(req.body);
    }
    return "";
});
app.use((0, morgan_1.default)(logs_utils_1.customColoredFormat));
app.use("/api/auth", auth_routes_1.default);
app.use("/api/auth/admin", auth_admin_routes_1.default);
app.use("/api/auth/kitchen", auth_kitchen_routes_1.default);
app.use("/api/auth/rider", auth_rider_routes_1.default);
app.use("/api/user", authenticate_middleware_1.default, user_routes_1.default);
app.use("/api/user-management", user_management_routes_1.default);
app.use("/api/customer-feedback", customer_feedback_routes_1.default);
app.use("/api/app-settings", app_settings_routes_1.default);
app.use("/api/meal-plan", meal_plan_routes_1.default);
app.use("/api/uploads", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), uploads_routes_1.default);
app.use("/api/payment", payment_routes_1.default);
app.use("/api/sales", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), sales_routes_1.default);
app.use("/api/order", authenticate_middleware_1.default, order_routes_1.default);
app.use("/api/admin/orders", authenticate_middleware_1.default, admin_orders_routes_1.default);
app.use("/api/delivery-board", authenticate_middleware_1.default, delivery_board_routes_1.default);
app.use("/api/delivery-labels", delivery_label_routes_1.default);
app.use("/api/inventory", inventory_routes_1.default);
app.use("/api/notifications", authenticate_middleware_1.default, notification_routes_1.default);
app.use("/api/ai-recommendation", ai_recommendation_routes_1.default);
app.use(error_middleware_1.default);
// ------- Graceful startup & shutdown -------
async function initMongo() {
    console.log("Connecting to MongoDB...");
    await (0, db_connection_1.default)();
    console.log("MongoDB connected");
    console.log("Registered models:", mongoose_1.default.modelNames());
}
async function initAgenda() {
    console.log("Starting Agenda...");
    await agenda_client_1.default.start();
    await (0, schedules_1.registerSchedules)();
    console.log("Agenda scheduler started");
    console.log(agenda_client_1.default._definitions);
}
async function initSSE() {
    console.log("Initializing SSE notifications...");
    (0, sse_instance_1.initializeSSE)();
    console.log("SSE notifications initialized");
}
async function startServer() {
    server = app.listen(env_1.PORT, () => {
        console.log(`Server listening on port ${env_1.PORT} in ${env_1.NODE_ENV} environment`);
        console.log(`Server is running on http://localhost:${env_1.PORT}`);
    });
}
async function shutdown(signal) {
    console.log(`\nShutdown signal received: ${signal}`);
    const timeout = setTimeout(() => {
        console.error("Shutdown timed out, forcing exit");
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    try {
        if (server) {
            console.log("Closing Express server...");
            await new Promise((resolve, reject) => {
                server.close((err) => {
                    if (err)
                        return reject(err);
                    console.log("Express server closed");
                    resolve();
                });
            });
        }
        console.log("Cleaning up SSE connections...");
        (0, sse_instance_1.cleanupSSE)();
        console.log("SSE connections cleaned up");
        console.log("Stopping Agenda...");
        await agenda_client_1.default.stop();
        console.log("Agenda stopped");
        console.log("Closing MongoDB connection...");
        await mongoose_1.default.connection.close();
        console.log("MongoDB connection closed");
        clearTimeout(timeout);
    }
    catch (err) {
        console.error("Error during shutdown:", err);
        clearTimeout(timeout);
        process.exit(1);
    }
}
async function bootstrap() {
    console.log("Bootstrapping application...");
    try {
        await initMongo();
        await initAgenda();
        // Agendash only available in development (fixes: CSP unsafe-eval/inline and SRI alerts)
        if (env_1.NODE_ENV !== "production") {
            const Agendash = (await import("agendash")).default;
            app.use("/dash", Agendash(agenda_client_1.default));
        }
        await startServer();
        await initSSE();
        console.log("Application started successfully");
    }
    catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
}
// Global signal handlers (registered once)
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
bootstrap();
