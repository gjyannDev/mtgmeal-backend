import express, { Router } from "express";
import { paymentWebhookController } from "../controllers/payment-webhook.controller";
import { createCheckoutSessionController } from "../controllers/payment.controller";

const paymentRouter = Router();

paymentRouter.post("/checkout-session", createCheckoutSessionController);
paymentRouter.post(
  "/webhooks/paymongo",
  express.raw({ type: "application/json" }),
  paymentWebhookController
);

export default paymentRouter;
