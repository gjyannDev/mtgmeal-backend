import { Model, PipelineStage, Types } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import DeliveryTask from "../models/delivery-task.model";
import {
  DeliveryTaskStatus,
  GroupedOrderData,
  IDeliveryTaskDocument,
} from "../types/delivery-task.types";
import { buildMatchStage } from "@/utils/utils";
import Order from "@/modules/orders/models/order.model";
import SaleTransactions from "@/modules/sales/models/sale-transactions.model";

export default class DeliveryTaskRepository extends BaseRepository<IDeliveryTaskDocument> {
  constructor(model: Model<IDeliveryTaskDocument> = DeliveryTask) {
    super(model);
  }

  /**
   * Get delivery tasks with populated order and rider details
   */
  async getDeliveryTasksWithDetails({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    taskStatus,
    assignedRiderId,
    pageIndex = 0,
    pageSize = 10,
  }: {
    deliveryDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
    taskStatus?: DeliveryTaskStatus;
    assignedRiderId?: string;
    pageIndex?: number;
    pageSize?: number;
  }) {
    const matchStage = buildMatchStage({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      taskStatus: {
        $nin: [
          DeliveryTaskStatus.Cancelled,
          DeliveryTaskStatus.Completed,
          DeliveryTaskStatus.OnHold,
        ],
      },
      assignedRiderId,
    });

    const pipeline: PipelineStage[] = [
      // 1️⃣ Match stage
      { $match: matchStage },

      // 2️⃣ Lookup orders
      {
        $lookup: {
          from: "orders",
          localField: "orderIds",
          foreignField: "_id",
          as: "orders",
        },
      },

      // 3️⃣ Get saleTransactionId from first order
      {
        $addFields: {
          saleTransactionId: { $arrayElemAt: ["$orders.saleTransactionId", 0] },
        },
      },

      // 4️⃣ Lookup sales
      {
        $lookup: {
          from: SaleTransactions.collection.name,
          localField: "saleTransactionId",
          foreignField: "_id",
          as: "sales",
        },
      },
      { $unwind: { path: "$sales", preserveNullAndEmptyArrays: true } },

      // 5️⃣ Lookup address
      {
        $lookup: {
          from: "addresses",
          localField: "addressId",
          foreignField: "_id",
          as: "address",
        },
      },
      { $unwind: { path: "$address", preserveNullAndEmptyArrays: true } },

      // 6️⃣ Lookup rider profile
      {
        $lookup: {
          from: "riderprofiles",
          localField: "assignedRiderId",
          foreignField: "userId",
          as: "riderProfile",
        },
      },
      { $unwind: { path: "$riderProfile", preserveNullAndEmptyArrays: true } },

      // 7️⃣ Add computed fields
      {
        $addFields: {
          orderCount: { $size: "$orderIds" },

          customerName: { $ifNull: ["$sales.customerName", ""] },

          addressLine: {
            $ifNull: [
              {
                $concat: [
                  { $ifNull: ["$address.line1", ""] },
                  {
                    $cond: [
                      {
                        $gt: [
                          {
                            $strLenCP: {
                              $ifNull: ["$address.line2", ""],
                            },
                          },
                          0,
                        ],
                      },
                      ", ",
                      "",
                    ],
                  },
                  { $ifNull: ["$address.line2", ""] },
                ],
              },
              "",
            ],
          },

          riderName: { $ifNull: ["$riderProfile.riderName", "Unassigned"] },

          riderPhone: { $ifNull: ["$riderProfile.phoneNumber", ""] },
        },
      },

      // 8️⃣ Project only the fields you want
      {
        $project: {
          _id: 1,
          orderIds: 1,
          addressId: 1,
          userId: 1,
          assignedRiderId: 1,
          deliveryArea: 1,
          deliveryWindow: 1,
          deliveryDate: 1,
          taskStatus: 1,
          notes: 1,
          completedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          orderCount: 1,
          customerName: 1,
          addressLine: 1,
          riderName: 1,
          riderPhone: 1,
          coordinates: 1,
          routeSequence: 1,
        },
      },

      // 9️⃣ Sort & paginate
      { $sort: { createdAt: -1 } },
      { $skip: pageIndex * pageSize },
      { $limit: pageSize },
    ];

    const countPipeline: PipelineStage[] = [
      { $match: matchStage },
      { $count: "totalCount" },
    ];

    const [rows, countResult] = await Promise.all([
      this.model.aggregate(pipeline),
      this.model.aggregate(countPipeline),
    ]);

    return {
      rows,
      totalCount: countResult[0]?.totalCount ?? 0,
    };
  }

  /**
   * !Get grouped unassigned delivery orders for creating delivery tasks
   * Groups orders by userId + addressId + deliveryDate + deliveryWindow
   */
  async getGroupedUnassignedOrders({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
  }: {
    deliveryDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
  }) {
    const matchStage = buildMatchStage({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      deliveryType: "local_delivery",
      deliveryTaskId: { $eq: null },
      orderStatus: { $nin: ["cancelled", "delivered", "picked_up"] },
    });

    const pipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $lookup: {
          from: "subscriptions",
          localField: "subscriptionId",
          foreignField: "_id",
          as: "subscription",
        },
      },
      { $unwind: { path: "$subscription", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: SaleTransactions.collection.name,
          localField: "saleTransactionId",
          foreignField: "_id",
          as: "sale",
        },
      },
      { $unwind: { path: "$sale", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            userId: "$userId",
            addressId: "$sale.addressId",
            deliveryWindow: "$deliveryWindow",
            deliveryDate: "$deliveryDate",
            deliveryArea: "$deliveryArea",
          },
          orderIds: { $push: "$_id" },
          orderCount: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          customerName: { $first: "$sale.customerName" },
          addressLine1: { $first: "$sale.metadata.address.line1" },
          city: { $first: "$sale.metadata.address.city" },
          mealPlanName: { $first: "$mealPlanName" },
          customerNotes: { $first: "$customerNotes" },
          mealsPerDay: { $first: "$numberOfMeals" },
          calories: { $first: "$calories" },
        },
      },
      {
        $project: {
          _id: 0,
          key: "$_id",
          orderIds: 1,
          orderCount: 1,
          totalAmount: 1,
          customerName: 1,
          addressLine1: 1,
          addressId: 1,
          city: 1,
          mealPlanName: 1,
          customerNotes: 1,
          mealsPerDay: 1,
          calories: 1,
        },
      },
      { $sort: { customerName: 1 } },
    ];

    const countPipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $lookup: {
          from: SaleTransactions.collection.name,
          localField: "saleTransactionId",
          foreignField: "_id",
          as: "sale",
        },
      },
      { $unwind: { path: "$sale", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            userId: "$userId",
            addressId: "$sale.metadata.address._id",
            deliveryWindow: "$deliveryWindow",
            deliveryDate: "$deliveryDate",
            deliveryArea: "$deliveryArea",
          },
        },
      },
      { $count: "totalCount" },
    ];

    const [rows, countResult] = await Promise.all([
      Order.aggregate(pipeline),
      Order.aggregate(countPipeline),
    ]);

    return {
      rows,
      totalCount: countResult[0]?.totalCount ?? 0,
    };
  }

  async getRiderTaskStatsCounts({
    riderId,
    deliveryDate,
  }: {
    riderId: string;
    deliveryDate?: string;
  }) {
    const matchFilter: Record<string, unknown> = {
      assignedRiderId: new Types.ObjectId(riderId),
    };
    if (deliveryDate) matchFilter.deliveryDate = deliveryDate;

    return this.model.aggregate<{ _id: string; count: number }>([
      { $match: matchFilter },
      { $group: { _id: "$taskStatus", count: { $sum: 1 } } },
    ]);
  }
}
