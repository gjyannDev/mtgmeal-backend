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
import { NotificationPaginatedTableParams } from "@/modules/inventory/types/inventory.types";

export default class NotificationService {
  private readonly notificationCrud: BaseService<INotificationDocument>;

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly sseService: NotificationSSEService,
  ) {
    this.notificationCrud = new BaseService<INotificationDocument>(
      notificationRepository,
    );
  }

  /**
   * Create a new notification
   * SSE will automatically broadcast via change stream
   */
  async createNotification(params: CreateNotificationParams) {
    const data: any = {
      ...params,
    };

    // Only set recipientId if it's provided
    if (params.recipientId) {
      data.recipientId =
        typeof params.recipientId === "string"
          ? new Types.ObjectId(params.recipientId)
          : params.recipientId;
    }

    return await this.notificationRepository.createNotificationRepository(data);
  }

  /**
   * Get paginated notifications with filtering
   * For full notifications history page
   */
  async getPaginatedNotifications({
    userId,
    userRole,
    status,
    category,
    priority,
    pageIndex,
    pageSize,
  }: NotificationPaginatedTableParams) {
    const query: any = {
      recipientId: userId,
    };

    // Only admins can see AllAdmins notifications
    if (userRole === "admin") {
      query.$or = [
        { recipientId: userId },
        { recipientType: NotificationRecipientType.AllAdmins },
      ];
      delete query.recipientId;
    } else if (userRole === "kitchen") {
      // Kitchen can only see stock-category AllAdmins notifications
      query.$or = [
        { recipientId: userId },
        {
          recipientType: NotificationRecipientType.AllAdmins,
          category: NotificationCategory.Stock,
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
      select:
        "_id category priority status title message metadata actionUrl actionLabel updatedAt createdAt",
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

  async getUnreadCount(
    userId: string | mongoose.Types.ObjectId,
    userRole?: string,
  ) {
    const filter: any = {
      status: NotificationStatus.Unread,
    };

    // Only admins can see AllAdmins notifications
    if (userRole === "admin") {
      filter.$or = [
        { recipientId: userId },
        { recipientType: NotificationRecipientType.AllAdmins },
      ];
    } else if (userRole === "kitchen") {
      // Kitchen only counts stock-category AllAdmins notifications
      filter.$or = [
        { recipientId: userId },
        {
          recipientType: NotificationRecipientType.AllAdmins,
          category: NotificationCategory.Stock,
        },
      ];
    } else {
      filter.recipientId = userId;
    }

    return await this.notificationRepository.countDoc({ filter });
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

  async markAllAsReadForUser(
    userId: string | mongoose.Types.ObjectId,
    userRole?: string,
  ) {
    const filter: any = {
      status: NotificationStatus.Unread,
    };

    // Only admins can mark AllAdmins notifications as read
    if (userRole === "admin") {
      filter.$or = [
        { recipientId: userId },
        { recipientType: NotificationRecipientType.AllAdmins },
      ];
    } else if (userRole === "kitchen") {
      // Kitchen can only mark stock AllAdmins notifications as read
      filter.$or = [
        { recipientId: userId },
        {
          recipientType: NotificationRecipientType.AllAdmins,
          category: NotificationCategory.Stock,
        },
      ];
    } else {
      filter.recipientId = userId;
    }

    return await this.notificationCrud.updateMany({
      filter,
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
