import mongoose, { Document, Model, Types } from "mongoose";

export enum NotificationCategory {
  Stock = "stock",
  Subscription = "subscription",
  Order = "order",
  Payment = "payment",
  System = "system",
  Delivery = "delivery",
}

export enum NotificationPriority {
  Critical = "critical", // Immediate action needed (0-2 days stock)
  High = "high", // Order this week (won't cover 2 weeks)
  Medium = "medium", // Monitor closely (barely covers 2 weeks)
  Low = "low",
  Good = "good", // Sufficient stock (no action needed)
}

export enum NotificationStatus {
  Unread = "unread",
  Read = "read",
  Dismissed = "dismissed",
}

export enum NotificationRecipientType {
  Admin = "admin",
  Rider = "rider",
  Customer = "customer",
  AllAdmins = "all_admins",
}

export enum NotificationType {
  TwoWeekForecast = "two_week_forecast", // Stock won't cover next 2 weeks
  Critical = "critical", // Stock critically low (can't fulfill current orders)
}

export interface INotification {
  category: NotificationCategory;
  type: string; // Specific type within category (e.g., "stock_low", "new_subscription")
  priority: NotificationPriority;
  status: NotificationStatus;

  // Recipients
  recipientType: NotificationRecipientType;
  recipientId?: mongoose.Types.ObjectId; // Specific user, or null for all admins

  // Content
  title: string;
  message: string;

  // Metadata - flexible JSON for category-specific data
  metadata: {
    [key: string]: any;
  };

  // Links/Actions
  actionUrl?: string; // Where to navigate when clicked
  actionLabel?: string; // Button text (e.g., "View Order", "Restock")

  // Tracking
  readAt?: Date;
  dismissedAt?: Date;
  lastAlertedAt?: Date;
  expiresAt?: Date;
}

export interface INotificationMethods {}

export interface INotificationDocument
  extends INotification, Document, INotificationMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotificationModel extends Model<
  INotificationDocument,
  {},
  INotificationMethods
> {}

// Type-safe metadata interfaces for different categories
export interface StockNotificationMetadata {
  itemId: mongoose.Types.ObjectId;
  itemName: string;
  currentStock: number;
  recommendedOrder: number;
  shortage: number;
  daysUntilStockout: number;
  twoWeekDemand: number;
  safetyBuffer: number;
  totalNeeded: number;
  unit: string;
  ordersAffected: number;
  previousPriority?: string; // Priority from previous check — used to detect escalation
}

export interface SubscriptionNotificationMetadata {
  customerId: string;
  customerName: string;
  customerEmail: string;
  subscriptionType: string;
  startDate: string;
}

export interface OrderNotificationMetadata {
  orderId: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: string;
}

export interface CancellationRequestNotificationMetadata {
  customerId: string;
  customerName: string;
  customerEmail: string;
  notificationId: string;
  subscriptionType: string;
  reason?: string;
  requestedAt: string;
}

export interface WeeklyMenuReminderNotificationMetadata {
  weekStartDate: string;
  weekEndDate: string;
  daysUntilDeadline: number;
}

export interface StockDeductionNotificationMetadata {
  kitchenDate: string;
  status: "completed" | "failed";
  ingredientsDeducted?: number;
  shortages?: string[];
}

export type CreateStockDeductionNotificationParams = {
  kitchenDate: string;
  status: "completed" | "failed";
  ingredientsDeducted?: number;
  shortages?: string[];
};

// Params types for notification handlers
export type CreateSubscriptionNotificationParams = {
  customerId: string;
  customerName: string;
  customerEmail: string;
  subscriptionType: string;
  startDate: string;
};

export type CreateCancellationRequestNotificationParams = {
  customerId: string;
  customerName: string;
  customerEmail: string;
  notificationId: string;
  subscriptionType: string;
  reason?: string;
  requestedAt: string;
};

export type CreateWeeklyMenuReminderNotificationParams = {
  weekStartDate: string;
  weekEndDate: string;
  daysUntilDeadline: number;
};

export type CreateStockAlertParams = {
  itemId: mongoose.Types.ObjectId;
  itemName: string;
  notificationType: NotificationType;
  status: NotificationStatus;
  priority: NotificationPriority;

  // Stock levels
  currentStock: number;
  twoWeekDemand: number; // How much needed for next 14 days
  safetyBuffer: number; // Extra buffer (20% of demand)
  totalNeeded: number; // twoWeekDemand + safetyBuffer
  shortage: number; // How much short (0 if sufficient)
  recommendedOrder: number; // Suggested order quantity

  // Additional info
  unit: string;
  daysUntilStockout: number; // Estimated days until stock runs out
  ordersAffected: number; // Number of upcoming orders needing this item
  // Optional: track escalation from previous check
  previousPriority?: NotificationPriority;
  message: string; // Human-readable alert message
};

export interface BackfillOrderNotificationMetadata {
  mealPlanId: string;
  weekStartISO: string;
  status: "completed" | "failed" | "partial";
  ordersCreated: number;
  ordersAttempted: number;
  errors?: string[];
}

export interface CustomerFeedbackNotificationMetadata {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  submittedAt: string;
}

export type CreateBackfillOrderNotificationParams = {
  mealPlanId: string;
  weekStartISO: string;
  status: "completed" | "failed" | "partial";
  ordersCreated: number;
  ordersAttempted: number;
  errors?: string[];
};

export type CreateCustomerFeedbackNotificationParams = {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  submittedAt: string;
};

export interface PaymentFailedNotificationMetadata {
  paymentEventId: string;
  paymentId: string;
  customerName: string;
  customerEmail: string;
  failedCode: string;
  failedMessage: string;
  amount?: number;
  currency?: string;
}

export type CreatePaymentFailedNotificationParams = {
  paymentEventId: string;
  paymentId: string;
  customerName: string;
  customerEmail: string;
  failedCode: string;
  failedMessage: string;
  amount?: number;
  currency?: string;
};

// ============ On-Hold Delivery Notification Types ============
export interface OnHoldDeliveryNotificationMetadata {
  taskId: string;
  customerName: string;
  customerEmail: string;
  deliveryDate: string;
  originalDeliveryDate: string;
  holdAttempts: number;
  holdReason?: string;
  mealPlanName: string;
}

export type CreateOnHoldSecondAttemptNotificationParams = {
  taskId: string;
  customerName: string;
  customerEmail: string;
  deliveryDate: string;
  originalDeliveryDate: string;
  holdReason?: string;
  mealPlanName: string;
};

export type CreateNotificationParams = {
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
};
