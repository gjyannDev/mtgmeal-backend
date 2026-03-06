import { Router } from "express";
import {
  createCheckoutSessionController,
  createPaymongoRefundController,
} from "../controllers/payment.controller";
import { validateRequest } from "@/middleware/validate-request.middleware";
import authenticate from "@/middleware/authenticate.middleware";
import requireActiveSession from "@/middleware/requireActiveSession.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import {
  CreateRefundSchema,
  CreateSessionSchema,
} from "@/modules/payments/payment.schema";

const paymentRouter = Router();

paymentRouter.post(
  "/checkout-session",
  authenticate,
  validateRequest({
    body: CreateSessionSchema,
  }),
  createCheckoutSessionController,
);

paymentRouter.post(
  "/refund",
  authenticate,
  requireActiveSession,
  requireRole(UserRole.Admin),
  validateRequest({
    body: CreateRefundSchema,
  }),
  createPaymongoRefundController,
);

export default paymentRouter;
