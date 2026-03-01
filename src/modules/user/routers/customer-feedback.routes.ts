import { Router } from "express";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import { sseService } from "@/modules/notifications/config/sse.instance";
import CustomerFeedbackRepository from "../repository/customer-feedback.repository";
import UserRepository from "../repository/user.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import CustomerFeedbackService from "../services/customer-feedback.services";
import CustomerFeedbackController from "../controllers/customer-feedback.controller";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "../types/user.types";

const customerFeedbackRouter = Router();

const customerFeedbackRepository = new CustomerFeedbackRepository();
const userRepository = new UserRepository();
const subscriptionRepository = new SubscriptionRepository();

const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

const customerFeedbackService = new CustomerFeedbackService(
  customerFeedbackRepository,
  userRepository,
  subscriptionRepository,
  notificationHandler,
);

const customerFeedbackController = new CustomerFeedbackController(
  customerFeedbackService,
);

// Public endpoint - for customer website contact form
customerFeedbackRouter.post(
  "/",
  customerFeedbackController.createFeedbackController,
);

// Protected endpoints - for admin
customerFeedbackRouter.use(authenticate);
customerFeedbackRouter.use(requireRole(UserRole.Admin));

customerFeedbackRouter.get(
  "/",
  customerFeedbackController.getAllFeedbacksController,
);

customerFeedbackRouter.get(
  "/stats",
  customerFeedbackController.getCustomerStatsController,
);

customerFeedbackRouter.get(
  "/:id",
  customerFeedbackController.getFeedbackByIdController,
);

customerFeedbackRouter.patch(
  "/:id/status",
  customerFeedbackController.updateFeedbackStatusController,
);

export default customerFeedbackRouter;
