"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notification_services_1 = __importDefault(require("../services/notification.services"));
const notification_repository_1 = __importDefault(require("../repository/notification.repository"));
const notification_controllers_1 = __importDefault(require("../../../modules/notifications/controllers/notification.controllers"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const notificationRouter = (0, express_1.Router)();
// Initialize services
const notificationRepository = new notification_repository_1.default();
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const notificationController = new notification_controllers_1.default(notificationService, sse_instance_1.sseService);
// SSE stream endpoint (must be first to avoid conflicts)
notificationRouter.get("/stream", notificationController.streamNotificationsController);
// REST endpoints
notificationRouter.get("/", notificationController.getPaginatedNotificationsController);
notificationRouter.get("/unread-count", notificationController.getUnreadCountController);
notificationRouter.patch("/:id/read", notificationController.markAsReadController);
notificationRouter.patch("/mark-read", notificationController.markManyAsReadController);
notificationRouter.patch("/mark-all-read", notificationController.markAllAsReadController);
notificationRouter.patch("/:id/dismiss", notificationController.dismissNotificationController);
exports.default = notificationRouter;
