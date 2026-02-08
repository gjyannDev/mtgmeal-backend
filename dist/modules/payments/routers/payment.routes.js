"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_controller_1 = require("../controllers/payment.controller");
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const payment_schema_1 = require("../../../modules/payments/payment.schema");
const paymentRouter = (0, express_1.Router)();
paymentRouter.post("/checkout-session", (0, validate_request_middleware_1.validateRequest)({
    body: payment_schema_1.CreateSessionSchema,
}), payment_controller_1.createCheckoutSessionController);
paymentRouter.post("/refund", (0, validate_request_middleware_1.validateRequest)({
    body: payment_schema_1.CreateRefundSchema,
}), payment_controller_1.createPaymongoRefundController);
exports.default = paymentRouter;
