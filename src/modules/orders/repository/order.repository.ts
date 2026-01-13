import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Order from "../models/order.model";
import { IOrderDocument, OrderStatus } from "../types/orders.types";
import { AggregatedReturnedPromiseData } from "@/modules/inventory/types/kitchen.stock.types";
import { AggregateIngredientParams } from "@/modules/inventory/types/inventory.types";
import { buildMatchStage } from "@/utils/utils";
// Return raw aggregation shape instead of AggregatedIngredient

export default class OrderRepository extends BaseRepository<IOrderDocument> {
  constructor(model: Model<IOrderDocument> = Order) {
    super(model);
  }

  updateOrCreateOrders = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<IOrderDocument>) => {
    return await this.findOrCreate({ filter, update, session });
  };

  async aggregateKitchenIngredientsByDate({
    kitchenDateISO,
    deliveryArea,
    deliveryWindow,
  }: AggregateIngredientParams): Promise<AggregatedReturnedPromiseData[]> {
    const aggregatedIng = await this.model.aggregate([
      {
        $match: buildMatchStage({
          kitchenDate: kitchenDateISO,
          deliveryArea,
          deliveryWindow,
          orderStatus: { $ne: OrderStatus.Cancelled },
        }),
      },
      { $unwind: "$meals" },
      { $unwind: "$meals.snapshot.ingredients" },
      {
        $group: {
          _id: {
            ingredientId: "$meals.snapshot.ingredients.ingredientId",
            unit: "$meals.snapshot.ingredients.unit",
          },
          ingredientName: {
            $first: "$meals.snapshot.ingredients.ingredientName",
          },
          totalQty: { $sum: "$meals.snapshot.ingredients.quantity" },
        },
      },
      {
        $lookup: {
          from: "items",
          localField: "_id.ingredientId",
          foreignField: "_id",
          as: "item",
        },
      },
      { $unwind: { path: "$item", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          ingredientName: { $ifNull: ["$item.itemName", "$ingredientName"] },
        },
      },
    ]);

    return aggregatedIng;
  }
}
