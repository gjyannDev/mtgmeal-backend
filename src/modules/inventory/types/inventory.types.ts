import mongoose, { Document, Model, Types } from "mongoose";

export enum UnitEnum {
  Kilogram = "kg",
  Gram = "g",
  Piece = "pc",
  Liter = "L",
  Milliliter = "ml",
}

export interface IMealIngredient {
  ingredientId: Types.ObjectId;
  quantity: number;
  unit: UnitEnum;
}

//Items Types
export interface IItems {
  sku: string;
  itemName: string;
  unit: UnitEnum;
  itemCategory: string;
  currentStock: number;
  reorderLevel: number;
  status: boolean;
  unitCost: number;
  itemNotes: string;
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IItemsMethods {}

export interface IItemsDocument extends IItems, Document, IItemsMethods {
  _id: mongoose.Types.ObjectId;
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IItemsModel extends Model<IItemsDocument, {}, IItemsMethods> {}

// Meals types
export interface IMeals {
  mealName: string;
  mealCategoryId: mongoose.Types.ObjectId;
  ingredientEntry: IMealIngredient[];
  isDeleted: boolean;
  deletedAt: Date;
}

export interface IMealsMethods {}

export interface IMealsDocument extends IMeals, Document, IMealsMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealsModel extends Model<IMealsDocument, {}, IMealsMethods> {}

// Meal Category
export interface IMealCategory {
  name: string;
  description?: string;
}

export interface IMealCategoryMethods {}

export interface IMealCategoryDocument
  extends IMealCategory,
    Document,
    IMealCategoryMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealCategoryModel
  extends Model<IMealCategoryDocument, {}, IMealCategoryMethods> {}

// Kitchen Stock Types
export type AggregateIngredientParams = {
  kitchenDateISO: string;
  deliveryArea?: string;
  deliveryWindow?: string;
};

//Notification Types

/**
 * Notification types for different alert scenarios
 */

export enum NotificationType {
  TwoWeekForecast = "two_week_forecast", // Stock won't cover next 2 weeks
  Critical = "critical", // Stock critically low (can't fulfill current orders)
}

/**
 * Priority levels for notifications
 * Determines urgency of action needed
 */
export enum NotificationPriority {
  Critical = "critical", // Immediate action needed (0-2 days stock)
  High = "high", // Order this week (won't cover 2 weeks)
  Medium = "medium", // Monitor closely (barely covers 2 weeks)
  Good = "good", // Sufficient stock (no action needed)
}

/**
 * Notification status for tracking
 */
export enum NotificationStatus {
  Unread = "unread", // New notification
  Read = "read", // Admin viewed but not acted on
  Dismissed = "dismissed", // Admin took action (ordered stock)
}

/**
 * Stock notification interface
 * Stores alerts for low stock items
 */
export interface IStockNotification {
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
  message: string; // Human-readable alert message

  // Tracking
  readAt: Date | null;
  dismissedAt: Date | null;
}

export interface IStockNotificationMethods {}

export interface IStockNotificationDocument
  extends IStockNotification,
    Document,
    IStockNotificationMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStockNotificationModel
  extends Model<IStockNotificationDocument, {}, IStockNotificationMethods> {}

/**
 * Two-week forecast result for a single item
 * Used to determine if reordering is needed
 */
export interface TwoWeekForecastResult {
  itemId: mongoose.Types.ObjectId;
  itemName: string;
  unit: string;

  // Current state
  currentStock: number;

  // Forward-looking demand (from scheduled orders)
  twoWeekDemand: number; // Total needed for next 14 days
  ordersAffected: number; // Number of orders requiring this item

  // Calculations
  safetyBuffer: number; // 20% of twoWeekDemand
  totalNeeded: number; // twoWeekDemand + safetyBuffer
  shortage: number; // currentStock - totalNeeded (negative = short)

  // Recommendations
  recommendedOrder: number; // Suggested quantity to order
  priority: NotificationPriority;
  daysUntilStockout: number; // Estimated days based on average daily usage

  // Status
  needsReorder: boolean; // True if stock insufficient
}

/**
 * Parameters for two-week forecast calculation
 */
export interface TwoWeekForecastParams {
  startDate?: string; // Start date (default: today)
  forecastDays?: number; // Number of days to forecast (default: 14)
  safetyBufferPercent?: number; // Safety buffer as percentage (default: 20%)
}
