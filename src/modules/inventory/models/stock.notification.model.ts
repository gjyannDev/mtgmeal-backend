import mongoose, { Schema } from "mongoose";
import {
  IStockNotificationDocument,
  IStockNotificationModel,
  NotificationPriority,
  NotificationStatus,
  NotificationType,
} from "../types/inventory.types";

/**
 * Stock Notification Schema
 *
 * Purpose: Store alerts when items need reordering based on upcoming orders
 *
 * Key Fields:
 * - itemId: Reference to the inventory item
 * - priority: How urgent is this alert (critical/high/medium/good)
 * - twoWeekDemand: Total quantity needed for next 14 days (from scheduled orders)
 * - currentStock: Current inventory level
 * - recommendedOrder: How much to order to maintain safety buffer
 *
 * Lifecycle:
 * 1. Created when stock check job detects low inventory
 * 2. Status: unread → read (when admin views) → dismissed (when action taken)
 * 3. Auto-updated daily as stock levels change
 */
const StockNotificationSchema = new mongoose.Schema<
  IStockNotificationDocument,
  IStockNotificationModel
>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true, // Index for fast lookups by item
    },
    itemName: {
      type: String,
      required: true,
    },
    notificationType: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(NotificationStatus),
      default: NotificationStatus.Unread,
      index: true, // Index to quickly find unread notifications
    },
    priority: {
      type: String,
      enum: Object.values(NotificationPriority),
      default: NotificationPriority.Medium,
      index: true, // Index to sort by priority
    },

    // Stock information
    currentStock: {
      type: Number,
      required: true,
    },
    twoWeekDemand: {
      type: Number,
      required: true,
    },
    safetyBuffer: {
      type: Number,
      required: true,
    },
    totalNeeded: {
      type: Number,
      required: true,
    },
    shortage: {
      type: Number,
      default: 0,
    },
    recommendedOrder: {
      type: Number,
      required: true,
    },

    // Additional info
    unit: {
      type: String,
      required: true,
    },
    daysUntilStockout: {
      type: Number,
      required: true,
    },
    ordersAffected: {
      type: Number,
      default: 0,
    },
    message: {
      type: String,
      required: true,
    },

    // Tracking timestamps
    readAt: {
      type: Date,
      default: null,
    },
    dismissedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // Auto-creates createdAt and updatedAt
  }
);

/**
 * Compound index for efficient queries
 * Commonly query: "Show me unread notifications sorted by priority"
 */
StockNotificationSchema.index(
  { status: 1, priority: 1, createdAt: -1 },
  { name: "status_priority_date" }
);

/**
 * Compound index to prevent duplicate notifications
 * Only one active notification per item
 */
StockNotificationSchema.index(
  { itemId: 1, status: 1 },
  {
    name: "item_status_unique",
    partialFilterExpression: {
      status: { $in: [NotificationStatus.Unread, NotificationStatus.Read] },
    },
  }
);

const StockNotificationModel = mongoose.model<
  IStockNotificationDocument,
  IStockNotificationModel
>("Stock Notification", StockNotificationSchema);

export default StockNotificationModel;
