import BaseRepository from "@/shared/BaseRepository";
import { IStockNotificationDocument } from "../types/inventory.types";
import StockNotificationModel from "@/modules/inventory/models/stock.notification.model";
import { ClientSession } from "mongoose";

/**
 * Stock Notification Repository
 *
 * Purpose: Handle database operations for stock notifications
 * Extends BaseRepository to inherit common CRUD operations
 *
 * BaseRepository provides:
 * - findById, findOne, findAll
 * - create, updateOne, deleteOne
 * - findOrCreate, bulkWrite
 * - Transaction support
 */
export default class StockNotificationRepository extends BaseRepository<IStockNotificationDocument> {
  constructor() {
    super(StockNotificationModel);
  }

  /**
   * Custom method: Find active (unread or read) notification for an item
   * Used to check if notification already exists before creating new one
   */
  findActiveNotificationForItem = async (itemId: string) => {
    return this.model.findOne({
      itemId,
      status: { $in: ["unread", "read"] }, // Not dismissed
    });
  };

  createNotification = async (
    data: Partial<IStockNotificationDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };
}
