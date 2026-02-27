"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const notification_types_1 = require("../types/notification.types");
const notificationSchema = new mongoose_1.default.Schema({
    category: {
        type: String,
        enum: Object.values(notification_types_1.NotificationCategory),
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
        enum: Object.values(notification_types_1.NotificationPriority),
        required: true,
        default: notification_types_1.NotificationPriority.Low,
    },
    status: {
        type: String,
        enum: Object.values(notification_types_1.NotificationStatus),
        required: true,
        default: notification_types_1.NotificationStatus.Unread,
        index: true,
    },
    recipientType: {
        type: String,
        enum: Object.values(notification_types_1.NotificationRecipientType),
        required: true,
        index: true,
    },
    recipientId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
        type: mongoose_1.default.Schema.Types.Mixed,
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
}, {
    timestamps: true,
});
// Compound indexes for common queries
notificationSchema.index({ recipientType: 1, status: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, status: 1, createdAt: -1 });
notificationSchema.index({ category: 1, status: 1 });
const NotificationModel = mongoose_1.default.model("Notification", notificationSchema);
exports.default = NotificationModel;
