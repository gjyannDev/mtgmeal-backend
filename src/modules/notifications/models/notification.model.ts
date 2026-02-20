import mongoose from "mongoose";
import {
  INotificationDocument,
  INotificationModel,
  NotificationCategory,
  NotificationPriority,
  NotificationStatus,
  NotificationRecipientType,
} from "../types/notification.types";

const notificationSchema = new mongoose.Schema<INotificationDocument>(
  {
    category: {
      type: String,
      enum: Object.values(NotificationCategory),
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: Object.values(NotificationPriority),
      required: true,
      default: NotificationPriority.Low,
    },
    status: {
      type: String,
      enum: Object.values(NotificationStatus),
      required: true,
      default: NotificationStatus.Unread,
      index: true,
    },
    recipientType: {
      type: String,
      enum: Object.values(NotificationRecipientType),
      required: true,
      index: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    actionUrl: String,
    actionLabel: String,
    readAt: {
      type: Date,
      default: null,
    },
    dismissedAt: {
      type: Date,
      default: null,
    },
    lastAlertedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Compound indexes for common queries
notificationSchema.index({ recipientType: 1, status: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, status: 1, createdAt: -1 });
notificationSchema.index({ category: 1, status: 1 });

const NotificationModel = mongoose.model<
  INotificationDocument,
  INotificationModel
>("Notification", notificationSchema);

export default NotificationModel;
