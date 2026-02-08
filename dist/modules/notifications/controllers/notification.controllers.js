"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const inventory_schema_1 = require("../../../modules/inventory/inventory.schema");
const logs_utils_1 = require("../../../utils/logs.utils");
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
class NotificationController {
    constructor(notificationService, sseService) {
        this.notificationService = notificationService;
        this.sseService = sseService;
        /**
         * SSE Endpoint - Stream real-time notifications
         * GET /api/notifications/stream
         */
        this.streamNotificationsController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId; // From authenticate middleware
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
        this.getPaginatedNotificationsController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = inventory_schema_1.PaginatedNotificationQuerySchema.safeParse(req.query);
            const userId = req.userId;
            const userRole = req.role || "customer";
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.NOT_FOUND, "Result failed.");
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "userId Not Found.");
            const { pageIndex, pageSize, filter, sort } = result.data;
            const { category, status, priority } = filter ?? {};
            const { notifications } = await this.notificationService.getPaginatedNotifications({
                userId,
                userRole,
                status,
                priority,
                category,
                pageIndex,
                pageSize,
            });
            logs_utils_1.logger.info("Fetched notifications page=%d size=%d total=%d", pageIndex, pageSize);
            return response_utils_1.default.ok(res, notifications);
        });
        /**
         * Get unread count
         * GET /api/notifications/unread-count
         */
        this.getUnreadCountController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            const userRole = req.role || "customer";
            const count = await this.notificationService.getUnreadCount(userId, userRole);
            return response_utils_1.default.ok(res, { count }, "Unread count retrieved successfully");
        });
        /**
         * Mark notification as read
         * PATCH /api/notifications/:id/read
         */
        this.markAsReadController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            await this.notificationService.markAsRead(id);
            return response_utils_1.default.ok(res, null, "Notification marked as read");
        });
        /**
         * Mark multiple notifications as read
         * PATCH /api/notifications/mark-read
         */
        this.markManyAsReadController = (0, catchError_utils_1.default)(async (req, res) => {
            const { notificationIds } = req.body;
            await this.notificationService.markManyAsRead(notificationIds);
            return response_utils_1.default.ok(res, null, "Notifications marked as read");
        });
        /**
         * Mark all as read
         * PATCH /api/notifications/mark-all-read
         */
        this.markAllAsReadController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            const userRole = req.role || "customer";
            await this.notificationService.markAllAsReadForUser(userId, userRole);
            return response_utils_1.default.ok(res, null, "All notifications marked as read");
        });
        /**
         * Dismiss notification
         * PATCH /api/notifications/:id/dismiss
         */
        this.dismissNotificationController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            await this.notificationService.dismissNotification(id);
            return response_utils_1.default.ok(res, null, "Notification dismissed");
        });
    }
}
exports.default = NotificationController;
