import BaseService from "@/shared/BaseService";
import NotificationRepository from "../repository/notification.repository";
import {
  CreateNotificationParams,
  INotificationDocument,
  NotificationCategory,
  NotificationRecipientType,
  NotificationStatus,
} from "../types/notification.types";
import mongoose, { Types } from "mongoose";
import NotificationSSEService from "@/modules/notifications/services/notification.sse.services";

export default class NotificationService {
  private readonly notificationCrud: BaseService<INotificationDocument>;

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly sseService: NotificationSSEService
  ) {
    this.notificationCrud = new BaseService<INotificationDocument>(
      notificationRepository
    );
  }

  /**
   * Create a new notification
   * SSE will automatically broadcast via change stream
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

  // ... rest of your existing methods stay the same ...

  async getNotificationsForUser(
    userId: string | mongoose.Types.ObjectId,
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

  async getUnreadCount(userId: string | mongoose.Types.ObjectId) {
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

  async markAllAsReadForUser(userId: string | mongoose.Types.ObjectId) {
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
