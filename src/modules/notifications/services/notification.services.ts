import BaseService from "@/shared/BaseService";
import NotificationRepository from "../repository/notification.repository";
import {
  INotificationDocument,
  NotificationCategory,
  NotificationPriority,
  NotificationRecipientType,
  NotificationStatus,
} from "../types/notification.types";
import { Types } from "mongoose";

interface CreateNotificationParams {
  category: NotificationCategory;
  status: NotificationStatus;
  type: string;
  priority: NotificationPriority;
  recipientType: NotificationRecipientType;
  recipientId?: Types.ObjectId | string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  actionUrl?: string;
  actionLabel?: string;
  expiresAt?: Date;
}

export default class NotificationService {
  private readonly notificationCrud: BaseService<INotificationDocument>;

  constructor(private readonly notificationRepository: NotificationRepository) {
    this.notificationCrud = new BaseService<INotificationDocument>(
      notificationRepository
    );
  }

  /**
   * Create a new notification
   */
  async createNotification(params: CreateNotificationParams) {
    const data = {
      ...params,
      recipientId: params.recipientId
        ? typeof params.recipientId === "string"
          ? new Types.ObjectId(params.recipientId)
          : params.recipientId
        : undefined,
    };

    return await this.notificationRepository.createNotificationRepository(data);
  }

  /**
   * Get all notifications for a specific recipient
   */
  async getNotificationsForUser(
    userId: string,
    filters?: {
      status?: NotificationStatus;
      category?: NotificationCategory;
      limit?: number;
    }
  ) {
    const query: any = {
      $or: [
        { recipientId: userId },
        { recipientType: NotificationRecipientType.AllAdmins },
      ],
    };

    if (filters?.status) {
      query.status = filters.status;
    }

    if (filters?.category) {
      query.category = filters.category;
    }

    return await this.notificationCrud.findAllDataInCollection({
      filter: query,
      options: {
        sort: { createdAt: -1 },
        limit: filters?.limit || 50,
      },
    });
  }

  /**
   * Get unread count for a user
   */
  async getUnreadCount(userId: string) {
    return await this.notificationRepository.countDoc({
      filter: {
        $or: [
          { recipientId: userId },
          { recipientType: NotificationRecipientType.AllAdmins },
        ],
        status: NotificationStatus.Unread,
      },
    });
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string) {
    return await this.notificationCrud.updateOne({
      filter: { _id: notificationId },
      update: {
        $set: {
          status: NotificationStatus.Read,
          readAt: new Date(),
        },
      },
    });
  }

  /**
   * Mark multiple notifications as read
   */
  async markManyAsRead(notificationIds: string[]) {
    return await this.notificationCrud.updateMany({
      filter: { _id: { $in: notificationIds } },
      update: {
        $set: {
          status: NotificationStatus.Read,
          readAt: new Date(),
        },
      },
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsReadForUser(userId: string) {
    return await this.notificationCrud.updateMany({
      filter: {
        $or: [
          { recipientId: userId },
          { recipientType: NotificationRecipientType.AllAdmins },
        ],
        status: NotificationStatus.Unread,
      },
      update: {
        $set: {
          status: NotificationStatus.Read,
          readAt: new Date(),
        },
      },
    });
  }

  /**
   * Dismiss notification
   */
  async dismissNotification(notificationId: string) {
    return await this.notificationCrud.updateOne({
      filter: { _id: notificationId },
      update: {
        $set: {
          status: NotificationStatus.Dismissed,
          dismissedAt: new Date(),
        },
      },
    });
  }

  /**
   * Delete old notifications (cleanup job)
   */
  async deleteExpiredNotifications() {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return await this.notificationRepository.deleteMany({
      filter: {
        $or: [
          { expiresAt: { $lt: new Date() } },
          {
            status: NotificationStatus.Dismissed,
            dismissedAt: { $lt: thirtyDaysAgo },
          },
        ],
      },
    });
  }
}
