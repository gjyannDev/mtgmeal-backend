import NotificationModel from "@/modules/notifications/models/notification.model";
import { INotificationDocument } from "@/modules/notifications/types/notification.types";
import BaseRepository from "@/shared/BaseRepository";
import { ClientSession } from "mongoose";

export default class NotificationRepository extends BaseRepository<INotificationDocument> {
  constructor() {
    super(NotificationModel);
  }

  createNotificationRepository = async (
    data: Partial<INotificationDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };

  findActiveNotificationForItem = async (itemId: string) => {
    return this.model.findOne({
      itemId,
      status: { $in: ["unread", "read"] }, // Not dismissed
    });
  };
}
