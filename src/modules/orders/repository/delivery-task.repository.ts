import { Model, PipelineStage } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import DeliveryTask from "../models/delivery-task.model";
import {
  DeliveryTaskStatus,
  GroupedOrderData,
  IDeliveryTaskDocument,
} from "../types/delivery-task.types";
import { buildMatchStage } from "@/utils/utils";
import Order from "@/modules/orders/models/order.model";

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
      taskStatus,
      assignedRiderId: assignedRiderId ? { $eq: assignedRiderId } : undefined,
    });

    const pipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $lookup: {
          from: "orders",
          localField: "orderIds",
          foreignField: "_id",
          as: "orders",
        },
      },
      {
        $lookup: {
          from: "addresses",
          localField: "addressId",
          foreignField: "_id",
          as: "address",
        },
      },
      { $unwind: { path: "$address", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "assignedRiderId",
          foreignField: "_id",
          as: "rider",
        },
      },
      { $unwind: { path: "$rider", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "riderprofiles",
          localField: "assignedRiderId",
          foreignField: "userId",
          as: "riderProfile",
        },
      },
      { $unwind: { path: "$riderProfile", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          orderCount: { $size: "$orderIds" },
          totalAmount: { $sum: "$orders.amount" },
          customerName: "$address.fullName",
          addressLine: {
            $concat: [
              "$address.line1",
              {
                $cond: [
                  {
                    $gt: [
                      { $strLenCP: { $ifNull: ["$address.line2", ""] } },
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
          riderName: "$rider.email",
          riderPhone: "$riderProfile.phoneNumber",
        },
      },
      {
        $project: {
          orders: 0,
          "rider.password": 0,
        },
      },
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
      deliveryTaskId: null,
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
          from: "addresses",
          let: {
            userId: "$userId",
            deliveryArea: "$deliveryArea",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: ["$city", "$$deliveryArea"] },
                  ],
                },
              },
            },
            { $limit: 1 },
          ],
          as: "address",
        },
      },
      { $unwind: { path: "$address", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            userId: "$userId",
            addressId: "$address._id",
            deliveryWindow: "$deliveryWindow",
            deliveryDate: "$deliveryDate",
            deliveryArea: "$deliveryArea",
          },
          orderIds: { $push: "$_id" },
          orderCount: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          customerName: { $first: "$address.fullName" },
          addressLine1: { $first: "$address.line1" },
          city: { $first: "$address.city" },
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
          city: 1,
        },
      },
      { $sort: { customerName: 1 } },
    ];

    const countPipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $lookup: {
          from: "addresses",
          let: {
            userId: "$userId",
            deliveryArea: "$deliveryArea",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: ["$city", "$$deliveryArea"] },
                  ],
                },
              },
            },
            { $limit: 1 },
          ],
          as: "address",
        },
      },
      { $unwind: { path: "$address", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            userId: "$userId",
            addressId: "$address._id",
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

  /**
   * Check if orders are already assigned to a delivery task
   */
  async findTasksContainingOrders(orderIds: string[]) {
    return this.model.find({
      orderIds: { $in: orderIds },
    });
  }
}
