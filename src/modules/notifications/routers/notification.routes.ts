import { Router } from "express";
import NotificationService from "../services/notification.services";
import NotificationRepository from "../repository/notification.repository";
import NotificationController from "@/modules/notifications/controllers/notification.controllers";
import { sseService } from "@/modules/notifications/config/sse.instance";

const notificationRouter = Router();

// Initialize services
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(
  notificationRepository,
  sseService
);
const notificationController = new NotificationController(
  notificationService,
  sseService
);

// SSE stream endpoint (must be first to avoid conflicts)
notificationRouter.get(
  "/stream",
  notificationController.streamNotificationsController
);

// REST endpoints
notificationRouter.get(
  "/",
  notificationController.getPaginatedNotificationsController
);
notificationRouter.get(
  "/unread-count",
  notificationController.getUnreadCountController
);
notificationRouter.patch(
  "/:id/read",
  notificationController.markAsReadController
);
notificationRouter.patch(
  "/mark-read",
  notificationController.markManyAsReadController
);
notificationRouter.patch(
  "/mark-all-read",
  notificationController.markAllAsReadController
);
notificationRouter.patch(
  "/:id/dismiss",
  notificationController.dismissNotificationController
);

export default notificationRouter;
