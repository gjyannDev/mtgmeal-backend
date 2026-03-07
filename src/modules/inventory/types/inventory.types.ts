import { NotificationPriority } from "@/modules/notifications/types/notification.types";
import mongoose, { Document, Model, Types } from "mongoose";

export enum UnitEnum {
  Kilogram = "kg",
  Gram = "g",
  Piece = "pc",
  Liter = "L",
  Milliliter = "ml",
}

export enum ItemPackagingEnum {
  Sack = "sack",
  Box = "box",
  Tray = "tray",
  Pack = "pack",
  Bottle = "bottle",
  Can = "can",
}

export enum ItemCategoryEnum {
  Meat = "meat",
  Vegetables = "vegetables",
  Fruits = "fruits",
  Dairy = "dairy",
  DryGoods = "dry_goods",
  Spices = "spices",
  Beverages = "beverages",
  Condiments = "condiments",
  FrozenGoods = "frozen_goods",
  Packaging = "packaging",
}

export enum StockAlertCategoryEnum {
  OutOfStock = "outOfStock",
  Critical = "critical",
  LowsStock = "lowStock",
  ReorderNeeded = "reorderNeeded",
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
  itemUnit: ItemPackagingEnum;
  itemCategory: ItemCategoryEnum;
  currentStock: number;
  reorderLevel: number;
  stockStatus: NotificationPriority;
  expirationDate: Date | null;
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
  allergenTags: string[];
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
  extends IMealCategory, Document, IMealCategoryMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMealCategoryModel extends Model<
  IMealCategoryDocument,
  {},
  IMealCategoryMethods
> {}

// Kitchen Stock Types
export type AggregateIngredientParams = {
  kitchenDateISO: string;
  deliveryArea?: string;
  deliveryWindow?: string;
  customerNotes?: string; // "with_notes" | "without_notes" | undefined
};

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
  shortage: number; // totalNeeded - currentStock (positive = short)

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

//Stock Alert Types
export type NotificationPaginatedTableParams = {
  userId: mongoose.Types.ObjectId;
  userRole?: string;
  status?: string;
  priority?: string;
  category?: string;
  pageIndex: number;
  pageSize: number;
};

export type StockAlertSummaryParams = TwoWeekForecastParams & {
  includeItems?: boolean;
  pageIndex?: number;
  pageSize?: number;
};

// Stock Status Report Types
export interface StockStatusReportItem {
  sku: string;
  itemName: string;
  itemCategory: string | null;
  currentStock: number;
  unit: string;
  reorderLevel: number;
  unitCost: number;
  expirationDate: Date | null;
  twoWeekDemand: number;
  daysUntilStockout: number;
  recommendedOrder: number;
  priority: NotificationPriority;
  totalValue: number;
}

export interface StockStatusReportSummary {
  totalItems: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  goodCount: number;
  totalStockValue: number;
  buyListGenerated: boolean;
}

export interface StockStatusReportData {
  reportNumber: string;
  generatedAt: string;
  summary: StockStatusReportSummary;
  items: StockStatusReportItem[];
  flaggedItems: StockStatusReportItem[];
}
