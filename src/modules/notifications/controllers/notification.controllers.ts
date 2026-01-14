import { Request, RequestHandler, Response } from "express";
import NotificationService from "../services/notification.services";
import {
  NotificationCategory,
  NotificationStatus,
} from "../types/notification.types";
import { OK } from "@/constants/httpStatusCode";
import NotificationSSEService from "@/modules/notifications/services/notification.sse.services";
import catchErrors from "@/utils/catchError.utils";

export default class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly sseService: NotificationSSEService
  ) {}

  /**
   * SSE Endpoint - Stream real-time notifications
   * GET /api/notifications/stream
   */
  streamNotifications: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const userId = req.userId!; // From authenticate middleware
      const userRole = req.role || "customer"; // From authenticate middleware

      console.log(`SSE connection initiated for user ${userId} (${userRole})`);

      // Register this client with SSE service
      this.sseService.addClient(userId, userRole, res);

      // Note: Don't call res.send() or res.json() here
      // The connection stays open for SSE
    }
  );

  /**
   * Get all notifications for current user
   * GET /api/notifications
   */
  getNotifications: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const userId = req.userId!;
      const { status, category, limit } = req.query;

      const notifications =
        await this.notificationService.getNotificationsForUser(userId, {
          status: status as NotificationStatus,
          category: category as NotificationCategory,
          limit: limit ? parseInt(limit as string) : undefined,
        });

      return res.status(OK).json({
        message: "Notifications retrieved successfully",
        data: notifications,
      });
    }
  );

  /**
   * Get unread count
   * GET /api/notifications/unread-count
   */
  getUnreadCount: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const userId = req.userId!;
      const count = await this.notificationService.getUnreadCount(userId);

      return res.status(OK).json({
        message: "Unread count retrieved successfully",
        data: { count },
      });
    }
  );

  /**
   * Mark notification as read
   * PATCH /api/notifications/:id/read
   */
  markAsRead: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const { id } = req.params;
      await this.notificationService.markAsRead(id);

      return res.status(OK).json({
        message: "Notification marked as read",
      });
    }
  );

  /**
   * Mark multiple notifications as read
   * PATCH /api/notifications/mark-read
   */
  markManyAsRead: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const { notificationIds } = req.body;
      await this.notificationService.markManyAsRead(notificationIds);

      return res.status(OK).json({
        message: "Notifications marked as read",
      });
    }
  );

  /**
   * Mark all as read
   * PATCH /api/notifications/mark-all-read
   */
  markAllAsRead: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const userId = req.userId!;
      await this.notificationService.markAllAsReadForUser(userId);

      return res.status(OK).json({
        message: "All notifications marked as read",
      });
    }
  );

  /**
   * Dismiss notification
   * PATCH /api/notifications/:id/dismiss
   */
  dismissNotification: RequestHandler = catchErrors(
    async (req: Request, res: Response) => {
      const { id } = req.params;
      await this.notificationService.dismissNotification(id);

      return res.status(OK).json({
        message: "Notification dismissed",
      });
    }
  );
}
