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

  static async getDKVOrdersTableData(
    query: any,
    pageIndex: number,
    pageSize: number
  ) {
    const [orders, totalCount] = await Promise.all([
      Order.find(query)
        .select(
          "mealPlanName orderStatus deliveryType deliveryWindow createdAt updatedAt kitchenDate deliveryDate deliveryArea"
        )
        .populate("saleTransactionId", "customerName")
        .skip(pageIndex * pageSize)
        .limit(pageSize)
        .sort({ kitchenDay: 1 }) //TODO: Fix this because there is none kitchen day in the data
        .lean(),
      Order.countDocuments(query), // <-- total count for pagination
    ]);

    return { rows: orders, totalCount };
  }
}
