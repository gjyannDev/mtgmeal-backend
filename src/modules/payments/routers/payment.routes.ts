import { Router } from "express";
import {
  createCheckoutSessionController,
  createPaymongoRefundController,
} from "../controllers/payment.controller";
import { validateRequest } from "@/middleware/validate-request.middleware";
import {
  CreateRefundSchema,
  CreateSessionSchema,
} from "@/modules/payments/payment.schema";

const paymentRouter = Router();

paymentRouter.post(
  "/checkout-session",
  validateRequest({
    body: CreateSessionSchema,
  }),
  createCheckoutSessionController,
);

paymentRouter.post(
  "/refund",
  validateRequest({
    body: CreateRefundSchema,
  }),
  createPaymongoRefundController,
);

export default paymentRouter;
