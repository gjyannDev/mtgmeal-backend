import { ClientSession } from "mongoose";
import Order from "../models/order.model";

export class OrderRepository {
  static async createOrders(filter: any, update: any, session: ClientSession) {
    return await Order.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    }).exec();
  }
}
