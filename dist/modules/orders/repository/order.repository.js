"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const order_model_1 = __importDefault(require("../models/order.model"));
const orders_types_1 = require("../types/orders.types");
const utils_1 = require("../../../utils/utils");
class OrderRepository extends BaseRepository_1.default {
    constructor(model = order_model_1.default) {
        super(model);
    }
    async aggregateKitchenIngredientsByDate({ kitchenDateISO, deliveryArea, deliveryWindow, customerNotes, }) {
        const customerNotesFilter = customerNotes === "with_notes"
            ? { $nin: [null, ""] }
            : customerNotes === "without_notes"
                ? { $in: [null, ""] }
                : undefined;
        const aggregatedIng = await this.model.aggregate([
            {
                $match: (0, utils_1.buildMatchStage)({
                    kitchenDate: kitchenDateISO,
                    deliveryArea,
                    deliveryWindow,
                    orderStatus: { $ne: orders_types_1.OrderStatus.Cancelled },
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
exports.default = OrderRepository;
