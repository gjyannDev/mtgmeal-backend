import { Router } from "express";
import { createCheckoutSessionController } from "../controllers/payment.controller";

const paymentRouter = Router();

paymentRouter.post("/checkout-session", createCheckoutSessionController);

export default paymentRouter;
