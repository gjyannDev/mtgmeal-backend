import NotificationService from "../services/notification.services";
import { NOT_FOUND } from "@/constants/httpStatusCode";
import NotificationSSEService from "@/modules/notifications/services/notification.sse.services";
import catchErrors from "@/utils/catchError.utils";
import appAssert from "@/utils/appAssert.utils";
import { PaginatedNotificationQuerySchema } from "@/modules/inventory/inventory.schema";
import { logger } from "@/utils/logs.utils";
import response from "@/utils/response.utils";

export default class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly sseService: NotificationSSEService,
  ) {}

  /**
   * SSE Endpoint - Stream real-time notifications
   * GET /api/notifications/stream
   */
  streamNotificationsController = catchErrors(async (req, res) => {
    const userId = req.userId!; // From authenticate middleware
    const userRole = req.role || "customer"; // From authenticate middleware

    console.log(`SSE connection initiated for user ${userId} (${userRole})`);

    // Register this client with SSE service
    this.sseService.addClient(userId, userRole, res);

    // Note: Don't call res.send() or res.json() here
    // The connection stays open for SSE
  });

  /**
   * Get all notifications for current user
   * GET /api/notifications
   */
  getPaginatedNotificationsController = catchErrors(async (req, res) => {
    const result = PaginatedNotificationQuerySchema.safeParse(req.query);
    const userId = req.userId!;
    const userRole = req.role || "customer";

    appAssert(result.success, NOT_FOUND, "Result failed.");
    appAssert(userId, NOT_FOUND, "userId Not Found.");

    const { pageIndex, pageSize, filter, sort } = result.data;
    const { category, status, priority } = filter ?? {};

    const { notifications } =
      await this.notificationService.getPaginatedNotifications({
        userId,
        userRole,
        status,
        priority,
        category,
        pageIndex,
        pageSize,
      });
    logger.info(
      "Fetched notifications page=%d size=%d total=%d",
      pageIndex,
      pageSize,
    );

    return response.ok(res, notifications);
  });

  /**
   * Get unread count
   * GET /api/notifications/unread-count
   */
  getUnreadCountController = catchErrors(async (req, res) => {
    const userId = req.userId!;
    const userRole = req.role || "customer";
    const count = await this.notificationService.getUnreadCount(
      userId,
      userRole,
    );

    return response.ok(res, { count }, "Unread count retrieved successfully");
  });

  /**
   * Mark notification as read
   * PATCH /api/notifications/:id/read
   */
  markAsReadController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    await this.notificationService.markAsRead(id);

    return response.ok(res, null, "Notification marked as read");
  });

  /**
   * Mark multiple notifications as read
   * PATCH /api/notifications/mark-read
   */
  markManyAsReadController = catchErrors(async (req, res) => {
    const { notificationIds } = req.body;
    await this.notificationService.markManyAsRead(notificationIds);

    return response.ok(res, null, "Notifications marked as read");
  });

  /**
   * Mark all as read
   * PATCH /api/notifications/mark-all-read
   */
  markAllAsReadController = catchErrors(async (req, res) => {
    const userId = req.userId!;
    const userRole = req.role || "customer";
    await this.notificationService.markAllAsReadForUser(userId, userRole);

    return response.ok(res, null, "All notifications marked as read");
  });

  /**
   * Dismiss notification
   * PATCH /api/notifications/:id/dismiss
   */
  dismissNotificationController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    await this.notificationService.dismissNotification(id);

    return response.ok(res, null, "Notification dismissed");
  });
}
