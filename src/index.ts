import "./config/env-loader.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import riderAdminRouter from "@/modules/auth/routers/auth.rider.routes";
import express, { Request } from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import connectToMongoDataBase from "./config/db.connection";
import { APP_ORIGIN, NODE_ENV, PORT } from "./config/env";
import { OK } from "./constants/httpStatusCode";
import authenticate from "./middleware/authenticate.middleware";
import { requireRole } from "./middleware/requireRole.middleware";
import { UserRole } from "./modules/user/types/user.types";
import errorHandler from "./middleware/error.middleware";
import authAdminRouter from "./modules/auth/routers/auth.admin.routes";
import authKitchenRouter from "./modules/auth/routers/auth.kitchen.routes";
import authRouter from "./modules/auth/routers/auth.routes";
import inventoryRouter from "./modules/inventory/routers/inventory.routes";
import mealPlanRouter from "./modules/meal-plans/routers/meal.plan.routes";
import ordersRouter from "./modules/orders/routers/order.routes";
import adminOrdersRouter from "./modules/orders/routers/admin-orders.routes";
import deliveryBoardRouter from "./modules/delivery/routers/delivery-board.routes";
import deliveryLabelRouter from "./modules/delivery/routers/delivery-label.routes";
import { paymentWebhookController } from "./modules/payments/controllers/payment-webhook.controller";
import paymentRouter from "./modules/payments/routers/payment.routes";
import salesRouter from "./modules/sales/routers/sales.routes";
import uploadRouter from "./modules/uploads/routers/uploads.routes";
import userRouter from "./modules/user/routers/user.routes";
import userManagementRouter from "./modules/user/routers/user-management.routes";
import customerFeedbackRouter from "./modules/user/routers/customer-feedback.routes";
import appSettingsRouter from "./modules/user/routers/app-settings.routes";
import "./queues/jobs";
import agenda from "./queues/agenda.client";
import Agendash from "agendash";
import { customColoredFormat } from "./utils/logs.utils";
import { registerSchedules } from "@/queues/schedules";
import notificationRouter from "@/modules/notifications/routers/notification.routes";
import aiRecommendationRouter from "@/modules/ai-recommendation/routers/ai-recommendation.routes";
import {
  cleanupSSE,
  initializeSSE,
} from "@/modules/notifications/config/sse.instance";

const app = express();
const SHUTDOWN_TIMEOUT_MS = 10000;

// Trust the first proxy (e.g. Nginx) so req.protocol / req.hostname
// reflect the real client values via X-Forwarded-* headers.
if (NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

let server: ReturnType<typeof app.listen> | undefined;

// ───── Security Headers ─────
app.use(helmet());

// ───── Rate Limiters ─────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts, please try again later.",
  },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many upload requests, please try again later." },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many payment requests, please try again later." },
});

app.use("/api/", globalLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/uploads", uploadLimiter);
app.use("/api/payment", paymentLimiter);

app.post(
  "/api/payment/webhooks/paymongo",
  express.raw({ type: "application/json" }),
  paymentWebhookController,
);

app.use("/dash", Agendash(agenda));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: APP_ORIGIN,
    credentials: true,
  }),
);

app.get("/", (req, res) => {
  return res.status(OK).json({
    status: "Good",
  });
});

const SENSITIVE_FIELDS = [
  "password",
  "currentPassword",
  "newPassword",
  "token",
  "code",
  "secret",
];

morgan.token("req-body", (req: Request) => {
  if (req.method === "POST" || req.method === "PUT") {
    if (Buffer.isBuffer(req.body)) return "<raw buffer>";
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

app.use(morgan(customColoredFormat as any));

app.use("/api/auth", authRouter);
app.use("/api/auth/admin", authAdminRouter);
app.use("/api/auth/kitchen", authKitchenRouter);
app.use("/api/auth/rider", riderAdminRouter);
app.use("/api/user", authenticate, userRouter);
app.use("/api/user-management", userManagementRouter);
app.use("/api/customer-feedback", customerFeedbackRouter);
app.use("/api/app-settings", appSettingsRouter);
app.use("/api/meal-plan", mealPlanRouter);
app.use(
  "/api/uploads",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  uploadRouter,
);
app.use("/api/payment", paymentRouter);
app.use("/api/sales", authenticate, requireRole(UserRole.Admin), salesRouter);
app.use("/api/order", authenticate, ordersRouter);
app.use("/api/admin/orders", authenticate, adminOrdersRouter);
app.use("/api/delivery-board", authenticate, deliveryBoardRouter);
app.use("/api/delivery-labels", deliveryLabelRouter);
app.use("/api/inventory", inventoryRouter);
app.use("/api/notifications", authenticate, notificationRouter);
app.use("/api/ai-recommendation", aiRecommendationRouter);

app.use(errorHandler);

// ------- Graceful startup & shutdown -------
async function initMongo() {
  console.log("Connecting to MongoDB...");
  await connectToMongoDataBase();
  console.log("MongoDB connected");
  console.log("Registered models:", mongoose.modelNames());
}

async function initAgenda() {
  console.log("Starting Agenda...");
  await agenda.start();
  await registerSchedules();

  console.log("Agenda scheduler started");
  console.log(agenda._definitions);
}

async function initSSE() {
  console.log("Initializing SSE notifications...");
  initializeSSE();
  console.log("SSE notifications initialized");
}

async function startServer() {
  server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT} in ${NODE_ENV} environment`);
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

async function shutdown(signal?: string) {
  console.log(`\nShutdown signal received: ${signal}`);

  const timeout = setTimeout(() => {
    console.error("Shutdown timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    if (server) {
      console.log("Closing Express server...");
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => {
          if (err) return reject(err);
          console.log("Express server closed");
          resolve();
        });
      });
    }

    console.log("Cleaning up SSE connections...");
    cleanupSSE();
    console.log("SSE connections cleaned up");

    console.log("Stopping Agenda...");
    await agenda.stop();
    console.log("Agenda stopped");

    console.log("Closing MongoDB connection...");
    await mongoose.connection.close();
    console.log("MongoDB connection closed");

    clearTimeout(timeout);
  } catch (err) {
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
    await startServer();
    await initSSE();
    console.log("Application started successfully");
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

// Global signal handlers (registered once)
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

bootstrap();
