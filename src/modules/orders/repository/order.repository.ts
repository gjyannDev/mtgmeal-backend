import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Order from "../models/order.model";
import { IOrderDocument, OrderStatus } from "../types/orders.types";
import { AggregatedReturnedPromiseData } from "@/modules/inventory/types/kitchen.stock.types";
import { AggregateIngredientParams } from "@/modules/inventory/types/inventory.types";
import { buildMatchStage } from "@/utils/utils";

export default class OrderRepository extends BaseRepository<IOrderDocument> {
  constructor(model: Model<IOrderDocument> = Order) {
    super(model);
  }

  async aggregateKitchenIngredientsByDate({
    kitchenDateISO,
    deliveryArea,
    deliveryWindow,
    customerNotes,
  }: AggregateIngredientParams): Promise<AggregatedReturnedPromiseData[]> {
    const customerNotesFilter =
      customerNotes === "with_notes"
        ? { $nin: [null, ""] }
        : customerNotes === "without_notes"
          ? { $in: [null, ""] }
          : undefined;

    const aggregatedIng = await this.model.aggregate([
      {
        $match: buildMatchStage({
          kitchenDate: kitchenDateISO,
          deliveryArea,
          deliveryWindow,
          orderStatus: { $ne: OrderStatus.Cancelled },
          ...(customerNotesFilter
            ? { customerNotes: customerNotesFilter }
            : {}),
        }),
      },
      { $unwind: "$meals" },
      { $unwind: "$meals.snapshot.ingredients" },
      {
        // Normalize the stored unit to lowercase before grouping so that
        // case variations (e.g. "PC" vs "pc") don't produce separate groups
        // and inflate/deflate the aggregated totals.
        $addFields: {
          "meals.snapshot.ingredients.unit": {
            $toLower: "$meals.snapshot.ingredients.unit",
          },
        },
      },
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
