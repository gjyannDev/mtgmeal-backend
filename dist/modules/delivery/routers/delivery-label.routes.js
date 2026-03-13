"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const delivery_label_controller_1 = __importDefault(require("../controllers/delivery-label.controller"));
const delivery_label_services_1 = __importDefault(require("../services/delivery-label.services"));
const delivery_label_repository_1 = __importDefault(require("../repository/delivery-label.repository"));
const delivery_task_repository_1 = __importDefault(require("../repository/delivery-task.repository"));
const order_repository_1 = __importDefault(require("../../../modules/orders/repository/order.repository"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const delivery_label_schema_1 = require("../delivery-label.schema");
const deliveryLabelRouter = (0, express_1.Router)();
// Initialize repositories
const deliveryLabelRepository = new delivery_label_repository_1.default();
const deliveryTaskRepository = new delivery_task_repository_1.default();
const orderRepository = new order_repository_1.default();
// Initialize service
const deliveryLabelService = new delivery_label_services_1.default(deliveryLabelRepository, deliveryTaskRepository, orderRepository);
// Initialize controller
const deliveryLabelController = new delivery_label_controller_1.default(deliveryLabelService);
// ============ Admin Endpoints (Label Generation) ============
deliveryLabelRouter.post("/generate", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_label_schema_1.GenerateLabelsQuerySchema }), deliveryLabelController.generateLabelsController);
deliveryLabelRouter.get("/download", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_label_schema_1.GenerateLabelsQuerySchema }), deliveryLabelController.downloadLabelsPdfController);
// ============ Rider Endpoints (QR Code Scanning) ============
deliveryLabelRouter.get("/scan/:token", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ params: delivery_label_schema_1.TokenParamsSchema }), deliveryLabelController.getDeliveryByTokenController);
deliveryLabelRouter.patch("/scan/:token/status", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({
    params: delivery_label_schema_1.TokenParamsSchema,
    body: delivery_label_schema_1.UpdateStatusViaQrBodySchema,
}), deliveryLabelController.updateStatusViaQrController);
exports.default = deliveryLabelRouter;
