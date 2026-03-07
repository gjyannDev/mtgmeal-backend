"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notification_handler_1 = __importDefault(require("../../../modules/notifications/services/handlers/notification.handler"));
const notification_repository_1 = __importDefault(require("../../../modules/notifications/repository/notification.repository"));
const notification_services_1 = __importDefault(require("../../../modules/notifications/services/notification.services"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const customer_feedback_repository_1 = __importDefault(require("../repository/customer-feedback.repository"));
const user_repository_1 = __importDefault(require("../repository/user.repository"));
const subscription_repository_1 = __importDefault(require("../../../modules/orders/repository/subscription.repository"));
const customer_feedback_services_1 = __importDefault(require("../services/customer-feedback.services"));
const customer_feedback_controller_1 = __importDefault(require("../controllers/customer-feedback.controller"));
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../types/user.types");
const customerFeedbackRouter = (0, express_1.Router)();
const customerFeedbackRepository = new customer_feedback_repository_1.default();
const userRepository = new user_repository_1.default();
const subscriptionRepository = new subscription_repository_1.default();
const notificationRepository = new notification_repository_1.default();
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const notificationHandler = new notification_handler_1.default(notificationService);
const customerFeedbackService = new customer_feedback_services_1.default(customerFeedbackRepository, userRepository, subscriptionRepository, notificationHandler);
const customerFeedbackController = new customer_feedback_controller_1.default(customerFeedbackService);
// Public endpoint - for customer website contact form
customerFeedbackRouter.post("/", customerFeedbackController.createFeedbackController);
// Protected endpoints - for admin
customerFeedbackRouter.use(authenticate_middleware_1.default);
customerFeedbackRouter.use((0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin));
customerFeedbackRouter.get("/", customerFeedbackController.getAllFeedbacksController);
customerFeedbackRouter.get("/stats", customerFeedbackController.getCustomerStatsController);
customerFeedbackRouter.get("/:id", customerFeedbackController.getFeedbackByIdController);
customerFeedbackRouter.patch("/:id/status", customerFeedbackController.updateFeedbackStatusController);
exports.default = customerFeedbackRouter;
