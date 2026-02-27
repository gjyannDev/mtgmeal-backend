"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const notification_types_1 = require("../types/notification.types");
const mongoose_1 = require("mongoose");
class NotificationService {
    constructor(notificationRepository, sseService) {
        this.notificationRepository = notificationRepository;
        this.sseService = sseService;
        this.notificationCrud = new BaseService_1.default(notificationRepository);
    }
    /**
     * Create a new notification
     * SSE will automatically broadcast via change stream
     */
    async createNotification(params) {
        const data = {
            ...params,
        };
        // Only set recipientId if it's provided
        if (params.recipientId) {
            data.recipientId =
                typeof params.recipientId === "string"
                    ? new mongoose_1.Types.ObjectId(params.recipientId)
                    : params.recipientId;
        }
        return await this.notificationRepository.createNotificationRepository(data);
    }
    /**
     * Get paginated notifications with filtering
     * For full notifications history page
     */
    async getPaginatedNotifications({ userId, userRole, status, category, priority, pageIndex, pageSize, }) {
        const query = {
            recipientId: userId,
        };
        // Only admins can see AllAdmins notifications
        if (userRole === "admin") {
            query.$or = [
                { recipientId: userId },
                { recipientType: notification_types_1.NotificationRecipientType.AllAdmins },
            ];
            delete query.recipientId;
        }
        else if (userRole === "kitchen") {
            // Kitchen can only see stock-category AllAdmins notifications
            query.$or = [
                { recipientId: userId },
                {
                    recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
                    category: notification_types_1.NotificationCategory.Stock,
                },
            ];
            delete query.recipientId;
        }
        if (status && typeof status === "string") {
            query.status = status;
        }
        if (category && typeof category === "string") {
            query.category = category;
        }
        if (priority && typeof priority === "string") {
            query.priority = priority;
        }
        const options = {
            select: "_id category priority status title message metadata actionUrl actionLabel updatedAt createdAt",
            lean: true,
        };
        const notificationData = await this.notificationCrud.findPaginatedData({
            filter: query,
            pageIndex,
            pageSize,
            sort: { createdAt: -1 },
            options,
        });
        return {
            notifications: notificationData,
        };
    }
    async getUnreadCount(userId, userRole) {
        const filter = {
            status: notification_types_1.NotificationStatus.Unread,
        };
        // Only admins can see AllAdmins notifications
        if (userRole === "admin") {
            filter.$or = [
                { recipientId: userId },
                { recipientType: notification_types_1.NotificationRecipientType.AllAdmins },
            ];
        }
        else if (userRole === "kitchen") {
            // Kitchen only counts stock-category AllAdmins notifications
            filter.$or = [
                { recipientId: userId },
                {
                    recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
                    category: notification_types_1.NotificationCategory.Stock,
                },
            ];
        }
        else {
            filter.recipientId = userId;
        }
        return await this.notificationRepository.countDoc({ filter });
    }
    async markAsRead(notificationId) {
        return await this.notificationCrud.updateOne({
            filter: { _id: notificationId },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Read,
                    readAt: new Date(),
                },
            },
        });
    }
    async markManyAsRead(notificationIds) {
        return await this.notificationCrud.updateMany({
            filter: { _id: { $in: notificationIds } },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Read,
                    readAt: new Date(),
                },
            },
        });
    }
    async markAllAsReadForUser(userId, userRole) {
        const filter = {
            status: notification_types_1.NotificationStatus.Unread,
        };
        // Only admins can mark AllAdmins notifications as read
        if (userRole === "admin") {
            filter.$or = [
                { recipientId: userId },
                { recipientType: notification_types_1.NotificationRecipientType.AllAdmins },
            ];
        }
        else if (userRole === "kitchen") {
            // Kitchen can only mark stock AllAdmins notifications as read
            filter.$or = [
                { recipientId: userId },
                {
                    recipientType: notification_types_1.NotificationRecipientType.AllAdmins,
                    category: notification_types_1.NotificationCategory.Stock,
                },
            ];
        }
        else {
            filter.recipientId = userId;
        }
        return await this.notificationCrud.updateMany({
            filter,
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Read,
                    readAt: new Date(),
                },
            },
        });
    }
    async dismissNotification(notificationId) {
        return await this.notificationCrud.updateOne({
            filter: { _id: notificationId },
            update: {
                $set: {
                    status: notification_types_1.NotificationStatus.Dismissed,
                    dismissedAt: new Date(),
                },
            },
        });
    }
    async deleteExpiredNotifications() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return await this.notificationRepository.deleteMany({
            filter: {
                $or: [
                    { expiresAt: { $lt: new Date() } },
                    {
                        status: notification_types_1.NotificationStatus.Dismissed,
                        dismissedAt: { $lt: thirtyDaysAgo },
                    },
                ],
            },
        });
    }
}
exports.default = NotificationService;
