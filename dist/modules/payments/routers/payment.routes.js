"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_controller_1 = require("../controllers/payment.controller");
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireActiveSession_middleware_1 = __importDefault(require("../../../middleware/requireActiveSession.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const payment_schema_1 = require("../../../modules/payments/payment.schema");
const paymentRouter = (0, express_1.Router)();
paymentRouter.post("/checkout-session", authenticate_middleware_1.default, (0, validate_request_middleware_1.validateRequest)({
    body: payment_schema_1.CreateSessionSchema,
}), payment_controller_1.createCheckoutSessionController);
paymentRouter.post("/refund", authenticate_middleware_1.default, requireActiveSession_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    body: payment_schema_1.CreateRefundSchema,
}), payment_controller_1.createPaymongoRefundController);
exports.default = paymentRouter;
