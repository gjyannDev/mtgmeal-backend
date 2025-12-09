import cookieParser from "cookie-parser";
import cors from "cors";
import "dotenv/config";
import express, { Request } from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import path from "path";
import connectToMongoDataBase from "./config/db.connection";
import { APP_ORIGIN, NODE_ENV, PORT } from "./config/env";
import { OK } from "./constants/httpStatusCode";
import authenticate from "./middleware/authenticate.middleware";
import errorHandler from "./middleware/error.middleware";
import authAdminRouter from "./modules/auth/routers/auth.admin.routes";
import authRouter from "./modules/auth/routers/auth.routes";
import mealPlanCategoryRouter from "./modules/meal-plans/routers/meal-plan.category.routes";
import { paymentWebhookController } from "./modules/payments/controllers/payment-webhook.controller";
import paymentRouter from "./modules/payments/routers/payment.routes";
import uploadRouter from "./modules/uploads/routers/uploads.routes";
import addressRouter from "./modules/user/routers/address.routes";
import deliveryAreaRouter from "./modules/user/routers/delivery-area.routes";
import userRouter from "./modules/user/routers/user.routes";
import "./queues/payment.job";
import agenda from "./queues/payment.queue";
import { customColoredFormat } from "./utils/logs.utils";
import salesRouter from "./modules/sales/routers/sales.routes";
import ordersRouter from "./modules/orders/routers/order.routes";

const app = express();

//Called before adding the express.json middleware
app.post(
  "/payment/webhooks/paymongo",
  express.raw({ type: "application/json" }),
  paymentWebhookController
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: APP_ORIGIN,
    credentials: true,
  })
);

app.get("/", (req, res) => {
  return res.status(OK).json({
    status: "Good",
  });
});

morgan.token("req-body", (req: Request) => {
  if (req.method === "POST" || req.method === "PUT") {
    if (Buffer.isBuffer(req.body)) return "<raw buffer>";
    return JSON.stringify(req.body);
  }
  return "";
});

app.use(morgan(customColoredFormat as any));

app.use("/auth", authRouter);
app.use("/auth/admin", authAdminRouter);
app.use("/user", authenticate, userRouter);
app.use("/meal-plan", mealPlanCategoryRouter);
app.use("/api/uploads", uploadRouter);
app.use("/payment", paymentRouter);
app.use("/address", authenticate, addressRouter);
app.use("/delivery-area", deliveryAreaRouter);
app.use("/sales", salesRouter);
app.use("/order", ordersRouter);

app.use("/uploads", express.static(path.join(__dirname, "./uploads")));

app.use(errorHandler);

app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT} in ${NODE_ENV} environment`);
  console.log(`Serving is running on http://localhost:${PORT}`);

  // Use to see if the model is already on the database
  console.log(mongoose.modelNames());

  // Connect to MongoDB
  await connectToMongoDataBase();

  // Start Agenda
  await agenda.start();
  console.log("Agenda scheduler started");
});

//TODO: Handle shutdown gracefully
