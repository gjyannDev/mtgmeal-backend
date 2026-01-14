import { Router } from "express";
import authenticate from "@/middleware/authenticate.middleware";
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
  authenticate,
  notificationController.streamNotifications
);

// REST endpoints
notificationRouter.get(
  "/",
  authenticate,
  notificationController.getNotifications
);
notificationRouter.get(
  "/unread-count",
  authenticate,
  notificationController.getUnreadCount
);
notificationRouter.patch(
  "/:id/read",
  authenticate,
  notificationController.markAsRead
);
notificationRouter.patch(
  "/mark-read",
  authenticate,
  notificationController.markManyAsRead
);
notificationRouter.patch(
  "/mark-all-read",
  authenticate,
  notificationController.markAllAsRead
);
notificationRouter.patch(
  "/:id/dismiss",
  authenticate,
  notificationController.dismissNotification
);

export default notificationRouter;
