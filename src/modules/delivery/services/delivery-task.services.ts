import mongoose from "mongoose";
import BaseService from "@/shared/BaseService";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import RiderProfileRepository from "../repository/rider-profile.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import {
  AssignRiderToMultipleTaskParams,
  AssignRiderToTaskParams,
  CreateDeliveryTasksFromGroupingParams,
  DeliveryTaskStatus,
  ICoordinates,
  IDeliveryTaskDocument,
  IRiderProfileDocument,
  RiderFilterTypeParams,
  UnassignedDeliveryOrdersParams,
} from "../types/delivery-task.types";
import { OrderStatus } from "@/modules/orders/types/orders.types";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import AppErrorCode from "@/constants/appErrorCode";
import { IAddressDocument } from "@/modules/user/types/user.types";
import AddressRepository from "@/modules/user/repository/address.repository";

export default class DeliveryTaskService {
  private readonly deliveryTaskCrud: BaseService<IDeliveryTaskDocument>;
  private readonly riderProfileCrud: BaseService<IRiderProfileDocument>;
  private readonly addressCrud: BaseService<IAddressDocument>;

  constructor(
    private readonly deliveryTaskRepository: DeliveryTaskRepository,
    private readonly riderProfileRepository: RiderProfileRepository,
    private readonly orderRepository: OrderRepository,
    private readonly addressRepository: AddressRepository,
  ) {
    this.deliveryTaskCrud = new BaseService<IDeliveryTaskDocument>(
      deliveryTaskRepository,
    );
    this.riderProfileCrud = new BaseService<IRiderProfileDocument>(
      riderProfileRepository,
    );
    this.addressCrud = new BaseService<IAddressDocument>(addressRepository);
  }

  // ============ Unassigned Orders Methods ============
  getGroupedUnassignedOrders = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
  }: {
    deliveryDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
  }) => {
    return this.deliveryTaskRepository.getGroupedUnassignedOrders({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
    });
  };

  /**
   * Helper method to get coordinates from an address.
   * Returns the coordinates stored on the address (set from frontend map picker).
   */
  private getCoordinatesFromAddress = (
    address: IAddressDocument,
  ): ICoordinates => {
    // Return coordinates from address (set by frontend map picker)
    if (
      address.coordinates &&
      address.coordinates.latitude !== null &&
      address.coordinates.longitude !== null
    ) {
      return address.coordinates;
    }

    // No coordinates available - return null values
    return {
      latitude: null,
      longitude: null,
      accuracy: "none",
    };
  };

  getUnassignedDeliveryOrders = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    pageIndex,
    pageSize,
  }: UnassignedDeliveryOrdersParams) => {
    const filter: Record<string, unknown> = {
      deliveryDate,
      deliveryType: "local_delivery",
      deliveryTaskId: null,
      orderStatus: {
        $nin: [
          OrderStatus.Cancelled,
          OrderStatus.Delivered,
          OrderStatus.PickedUp,
        ],
      },
    };

    if (deliveryArea) filter.deliveryArea = deliveryArea;
    if (deliveryWindow) filter.deliveryWindow = deliveryWindow;

    return this.orderRepository.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: {
        select: "-meals -__v -updatedAt -paymentIntentId",
        populate: [{ path: "saleTransactionId", select: "customerName" }],
      },
    });
  };

  // ============ Delivery Task CRUD Methods ============
  createDeliveryTask = async ({ orderIds }: { orderIds: string[] }) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      // Validate orders exist and are eligible
      const orders = await this.orderRepository.findAllDataInCollection({
        filter: {
          _id: { $in: orderIds.map((id) => new mongoose.Types.ObjectId(id)) },
          deliveryType: "delivery",
          deliveryTaskId: null,
        },
        options: { session },
      });

      appAssert(
        orders.length === orderIds.length,
        BAD_REQUEST,
        "Some orders are not eligible for delivery task creation",
        AppErrorCode.ORDERS_ALREADY_IN_TASK,
      );

      // Check all orders have same grouping key
      const firstOrder = orders[0];
      const allSameGroup = orders.every(
        (order) =>
          order.userId.toString() === firstOrder.userId.toString() &&
          order.deliveryArea === firstOrder.deliveryArea &&
          order.deliveryWindow === firstOrder.deliveryWindow &&
          order.deliveryDate === firstOrder.deliveryDate,
      );

      appAssert(
        allSameGroup,
        BAD_REQUEST,
        "All orders must have the same user, delivery area, window, and date",
      );

      // Get address for the order (use first match by user + area)
      const addressResult = await this.addressCrud.findOne({
        filter: {
          userId: firstOrder.userId,
          city: { $regex: `^${firstOrder.deliveryArea}`, $options: "i" },
        },
        options: { session },
      });

      // Get coordinates from the address
      const coordinates = addressResult
        ? this.getCoordinatesFromAddress(addressResult as IAddressDocument)
        : { latitude: null, longitude: null, accuracy: "none" as const };

      // Create delivery task with coordinates
      const deliveryTask = await this.deliveryTaskRepository.create(
        {
          orderIds: orderIds.map((id) => new mongoose.Types.ObjectId(id)),
          addressId: (addressResult as any)._id,
          userId: new mongoose.Types.ObjectId(firstOrder.userId.toString()),
          deliveryArea: firstOrder.deliveryArea,
          deliveryWindow: firstOrder.deliveryWindow,
          deliveryDate: firstOrder.deliveryDate,
          assignedRiderId: null,
          taskStatus: DeliveryTaskStatus.Pending,
          notes: "",
          coordinates,
          routeSequence: null,
        },
        session,
      );

      // Update orders with delivery task reference
      await this.orderRepository.updateMany({
        filter: {
          _id: { $in: orderIds.map((id) => new mongoose.Types.ObjectId(id)) },
        },
        update: { $set: { deliveryTaskId: deliveryTask._id } },
        options: { session },
      });

      return deliveryTask;
    });
  };

  createDeliveryTasksFromGrouping = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    riderId,
  }: CreateDeliveryTasksFromGroupingParams) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const { rows: groupedOrders } = await this.getGroupedUnassignedOrders({
        deliveryDate,
        deliveryArea,
        deliveryWindow,
      });

      if (groupedOrders.length === 0) {
        return { createdTasks: 0, tasks: [] };
      }

      const tasks = [];

      for (const group of groupedOrders) {
        const candidateIds = (group.orderIds || []).map((id: any) =>
          id instanceof mongoose.Types.ObjectId
            ? id
            : new mongoose.Types.ObjectId(id),
        );

        if (candidateIds.length === 0) continue;

        const userId = new mongoose.Types.ObjectId(group.key.userId);
        const assignedRiderId = riderId
          ? new mongoose.Types.ObjectId(riderId)
          : null;

        // Fetch the address to get coordinates
        let coordinates: ICoordinates = {
          latitude: null,
          longitude: null,
          accuracy: "none",
        };

        if (group.key.addressId) {
          const address = await this.addressCrud.findOne({
            filter: {
              _id: new mongoose.Types.ObjectId(group.key.addressId),
            },
            options: { session },
          });

          if (address) {
            coordinates = this.getCoordinatesFromAddress(
              address as IAddressDocument,
            );
          }
        }

        try {
          // Try to create the task - will fail if duplicate exists
          const task = await this.deliveryTaskRepository.create(
            {
              orderIds: candidateIds,
              userId,
              addressId: group.key.addressId,
              deliveryArea: group.key.deliveryArea,
              deliveryWindow: group.key.deliveryWindow,
              deliveryDate: group.key.deliveryDate,
              assignedRiderId,
              taskStatus: DeliveryTaskStatus.Pending,
              notes: group.customerNotes,
              mealPlanName: group.mealPlanName,
              mealsPerDay: group.mealsPerDay,
              calories: group.calories,
              coordinates,
              routeSequence: null,
            },
            session,
          );

          // Link orders to this task atomically
          const updateResult = await this.orderRepository.updateMany({
            filter: {
              _id: { $in: candidateIds },
              deliveryTaskId: null,
            },
            update: { $set: { deliveryTaskId: task._id } },
            options: { session },
          });

          console.log(
            `Task ${task._id}: claimed ${updateResult?.modifiedCount || 0} orders`,
          );

          // include the newly created task in the tasks list
          tasks.push(task);
        } catch (error: any) {
          // Duplicate key error (code 11000) - task already exists
          if (error.code === 11000) {
            console.log(
              `Task already exists for user ${userId}, area ${group.key.deliveryArea}, window ${group.key.deliveryWindow}`,
            );

            // Find the existing task
            const existingTask = await this.deliveryTaskRepository.findOne({
              filter: {
                userId,
                deliveryArea: group.key.deliveryArea,
                deliveryWindow: group.key.deliveryWindow,
                deliveryDate: group.key.deliveryDate,
                taskStatus: {
                  $nin: [
                    DeliveryTaskStatus.Completed,
                    DeliveryTaskStatus.Cancelled,
                  ],
                },
              },
              options: { session },
            });

            if (existingTask) {
              // Try to claim any unclaimed orders for this existing task
              await this.orderRepository.updateMany({
                filter: {
                  _id: { $in: candidateIds },
                  deliveryTaskId: null,
                },
                update: { $set: { deliveryTaskId: existingTask._id } },
                options: { session },
              });

              // Update rider assignment if needed
              if (riderId && !existingTask.assignedRiderId) {
                existingTask.assignedRiderId = assignedRiderId;
                await this.addressCrud.findByIdAndUpdate({
                  id: existingTask._id.toString(),
                  update: { assignedRiderId },
                  options: { session },
                });
              }

              tasks.push(existingTask);
            }
          } else {
            // Re-throw unexpected errors
            throw error;
          }
        }
      }

      console.log(`Created/found ${tasks.length} tasks`);

      // If riderId is provided, assign only to tasks that are in Pending status
      if (riderId && tasks.length > 0) {
        const pendingTaskIds = tasks
          .filter((t) => t.taskStatus === DeliveryTaskStatus.Pending)
          .map((t) => t._id.toString());

        if (pendingTaskIds.length > 0) {
          console.log(
            `Assigning rider to ${pendingTaskIds.length} pending tasks`,
          );
          await this.assignRiderToMultipleTask(
            { taskIds: pendingTaskIds, riderId, skipValidation: true },
            session,
          );
        }
      }

      return { createdTasks: tasks.length, tasks };
    });
  };

  getDeliveryTasks = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    taskStatus,
    assignedRiderId,
    pageIndex,
    pageSize,
  }: {
    deliveryDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
    taskStatus?: DeliveryTaskStatus;
    assignedRiderId?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    return this.deliveryTaskRepository.getDeliveryTasksWithDetails({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      taskStatus,
      assignedRiderId,
      pageIndex,
      pageSize,
    });
  };

  getDeliveryTaskById = async (taskId: string) => {
    const task = await this.deliveryTaskCrud.findById({
      id: taskId,
      options: {
        lean: true,
        select: "-__v -updatedAt -createdAt",
        populate: [
          {
            path: "addressId",
            select: "fullName line1 city state postalCode email phone",
          },
        ],
      },
    });

    appAssert(
      task,
      NOT_FOUND,
      "Delivery task not found",
      AppErrorCode.DELIVERY_TASK_NOT_FOUND,
    );

    return task;
  };

  // ============ Rider Assignment Methods ============
  assignRiderToTask = async ({
    taskId,
    riderId,
    skipValidation = false,
  }: AssignRiderToTaskParams) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const task = await this.deliveryTaskCrud.findById({
        id: taskId,
        options: { lean: false },
      });

      appAssert(
        task,
        NOT_FOUND,
        "Delivery task not found",
        AppErrorCode.DELIVERY_TASK_NOT_FOUND,
      );
      appAssert(
        task.taskStatus === DeliveryTaskStatus.Pending,
        BAD_REQUEST,
        "Task is already assigned or in progress",
        AppErrorCode.DELIVERY_TASK_ALREADY_ASSIGNED,
      );

      // Validate rider can handle this delivery
      if (!skipValidation) {
        const rider = await this.riderProfileRepository.findOne({
          filter: {
            userId: riderId,
            isActive: true,
            deliveryAreas: { $in: [task.deliveryArea] },
            availableWindows: { $in: [task.deliveryWindow] },
          },
        });

        appAssert(
          rider,
          BAD_REQUEST,
          "Rider cannot handle deliveries in this area/window",
          AppErrorCode.RIDER_CANNOT_HANDLE_DELIVERY,
        );
      }

      // Update task
      const updatedTask = await this.deliveryTaskCrud.findByIdAndUpdate({
        id: taskId,
        update: {
          assignedRiderId: new mongoose.Types.ObjectId(riderId),
          taskStatus: DeliveryTaskStatus.Assigned,
        },
        options: { session, new: true },
      });

      // Update order statuses
      await this.orderRepository.updateMany({
        filter: { _id: { $in: task.orderIds } },
        update: { $set: { orderStatus: OrderStatus.Assigned } },
        options: { session },
      });

      return updatedTask;
    });
  };

  assignRiderToMultipleTask = async (
    { taskIds, riderId, skipValidation }: AssignRiderToMultipleTaskParams,
    externalSession?: mongoose.ClientSession,
  ) => {
    const run = async (session: mongoose.ClientSession) => {
      const objectIds = taskIds.map((id) => new mongoose.Types.ObjectId(id));

      // Fetch tasks
      const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
        filter: { _id: { $in: objectIds } },
        options: { lean: false, session },
      });

      console.log("TASK", tasks);

      appAssert(
        tasks.length === taskIds.length,
        NOT_FOUND,
        "Some delivery tasks were not found",
        AppErrorCode.DELIVERY_TASK_NOT_FOUND,
      );

      // Ensure all tasks are pending
      for (const task of tasks) {
        appAssert(
          task.taskStatus === DeliveryTaskStatus.Pending,
          BAD_REQUEST,
          "All tasks must be in Pending status to assign",
          AppErrorCode.DELIVERY_TASK_ALREADY_ASSIGNED,
        );
      }

      // Validate rider can handle each task (unless skipValidation)
      if (!skipValidation) {
        for (const task of tasks) {
          const rider = await this.riderProfileRepository.findOne({
            filter: {
              userId: riderId,
              isActive: true,
              deliveryAreas: { $in: [task.deliveryArea] },
              availableWindows: { $in: [task.deliveryWindow] },
            },
          });

          appAssert(
            rider,
            BAD_REQUEST,
            "Rider cannot handle deliveries in one of the task's area/window",
            AppErrorCode.RIDER_CANNOT_HANDLE_DELIVERY,
          );
        }
      }

      // Assign rider to tasks and update status
      await this.deliveryTaskCrud.updateMany({
        filter: { _id: { $in: objectIds } },
        update: {
          assignedRiderId: new mongoose.Types.ObjectId(riderId),
          taskStatus: DeliveryTaskStatus.Assigned,
        },
        options: { session },
      });

      // Update all orders in these tasks to Assigned
      const allOrderIds = tasks.flatMap((t) => t.orderIds || []);
      if (allOrderIds.length > 0) {
        await this.orderRepository.updateMany({
          filter: { _id: { $in: allOrderIds } },
          update: { $set: { orderStatus: OrderStatus.Assigned } },
          options: { session },
        });
      }

      // Return updated tasks
      const updatedTask = this.deliveryTaskCrud.findAllDataInCollection({
        filter: { _id: { $in: objectIds } },
        options: { lean: true, session },
      });

      return updatedTask;
    };

    if (externalSession) return run(externalSession);
    return this.deliveryTaskCrud.withTransaction(async (session) =>
      run(session),
    );
  };

  unassignRiderFromTask = async (taskId: string) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const task = await this.deliveryTaskCrud.findById({
        id: taskId,
        options: { lean: false },
      });

      appAssert(
        task,
        NOT_FOUND,
        "Delivery task not found",
        AppErrorCode.DELIVERY_TASK_NOT_FOUND,
      );
      appAssert(
        task.taskStatus === DeliveryTaskStatus.Assigned,
        BAD_REQUEST,
        "Can only unassign from assigned tasks",
      );

      const updatedTask = await this.deliveryTaskCrud.findByIdAndUpdate({
        id: taskId,
        update: {
          assignedRiderId: null,
          taskStatus: DeliveryTaskStatus.Pending,
        },
        options: { session, new: true },
      });

      // Revert order statuses
      await this.orderRepository.updateMany({
        filter: { _id: { $in: task.orderIds } },
        update: { $set: { orderStatus: OrderStatus.Prepared } },
        options: { session },
      });

      return updatedTask;
    });
  };

  // ============ Status Update Methods ============
  updateTaskStatus = async ({
    taskId,
    status,
  }: {
    taskId: string;
    status: DeliveryTaskStatus;
  }) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const task = await this.deliveryTaskCrud.findById({
        id: taskId,
        options: { lean: false },
      });

      appAssert(
        task,
        NOT_FOUND,
        "Delivery task not found",
        AppErrorCode.DELIVERY_TASK_NOT_FOUND,
      );

      // Validate status transitions
      const validTransitions: Record<DeliveryTaskStatus, DeliveryTaskStatus[]> =
        {
          [DeliveryTaskStatus.Pending]: [
            DeliveryTaskStatus.Assigned,
            DeliveryTaskStatus.Cancelled,
          ],
          [DeliveryTaskStatus.Assigned]: [
            DeliveryTaskStatus.OutForDelivery,
            DeliveryTaskStatus.Pending,
            DeliveryTaskStatus.Cancelled,
          ],
          [DeliveryTaskStatus.OutForDelivery]: [
            DeliveryTaskStatus.Completed,
            DeliveryTaskStatus.Cancelled,
          ],
          [DeliveryTaskStatus.Completed]: [],
          [DeliveryTaskStatus.Cancelled]: [],
          [DeliveryTaskStatus.OnHold]: [],
        };

      appAssert(
        validTransitions[task.taskStatus].includes(status),
        BAD_REQUEST,
        `Cannot transition from ${task.taskStatus} to ${status}`,
        AppErrorCode.INVALID_STATUS_TRANSITION,
      );

      // Map task status to order status
      const orderStatusMap: Record<DeliveryTaskStatus, OrderStatus> = {
        [DeliveryTaskStatus.Pending]: OrderStatus.Prepared,
        [DeliveryTaskStatus.Assigned]: OrderStatus.Assigned,
        [DeliveryTaskStatus.OutForDelivery]: OrderStatus.OutForDelivery,
        [DeliveryTaskStatus.Completed]: OrderStatus.Delivered,
        [DeliveryTaskStatus.Cancelled]: OrderStatus.Cancelled,
        [DeliveryTaskStatus.OnHold]: OrderStatus.OnHold,
      };

      const updateData: Record<string, unknown> = { taskStatus: status };
      if (status === DeliveryTaskStatus.Completed) {
        updateData.completedAt = new Date();
      }

      const updatedTask = await this.deliveryTaskCrud.findByIdAndUpdate({
        id: taskId,
        update: updateData,
        options: { session, new: true },
      });

      // Update all orders in the task
      await this.orderRepository.updateMany({
        filter: { _id: { $in: task.orderIds } },
        update: { $set: { orderStatus: orderStatusMap[status] } },
        options: { session },
      });

      return updatedTask;
    });
  };

  // ============ Pickup Order Methods ============
  markOrderAsPickedUp = async (orderId: string) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const order = await this.orderRepository.findById({
        id: orderId,
        options: { lean: false },
      });

      appAssert(order, NOT_FOUND, "Order not found");
      appAssert(
        order.deliveryType === "pickup",
        BAD_REQUEST,
        "Only pickup orders can be marked as picked up",
      );
      appAssert(
        order.orderStatus === OrderStatus.Prepared,
        BAD_REQUEST,
        "Order must be in Prepared status to be picked up",
      );

      const updatedOrder = await this.orderRepository.findByIdAndUpdate({
        id: orderId,
        update: { orderStatus: OrderStatus.PickedUp },
        options: { session, new: true },
      });

      return updatedOrder;
    });
  };

  markMultipleOrdersAsPickedUp = async (orderIds: string[]) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      const orders = await this.orderRepository.findAllDataInCollection({
        filter: { _id: { $in: orderIds } },
        options: { lean: false, session },
      });

      appAssert(
        orders.length === orderIds.length,
        NOT_FOUND,
        "Some orders were not found",
      );

      for (const order of orders) {
        appAssert(
          order.deliveryType === "store_pickup",
          BAD_REQUEST,
          `Order is not a pickup order`,
        );

        appAssert(
          order.orderStatus === OrderStatus.Prepared,
          BAD_REQUEST,
          `Order must be in Prepared status`,
        );
      }

      await this.orderRepository.updateMany({
        filter: { _id: { $in: orderIds } },
        update: { orderStatus: OrderStatus.PickedUp },
        options: { session },
      });

      const updatedOrders = await this.orderRepository.findAllDataInCollection({
        filter: { _id: { $in: orderIds } },
        options: { session, lean: true },
      });

      return updatedOrders;
    });
  };

  getUnassignedPickUpOrders = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    pageIndex,
    pageSize,
  }: UnassignedDeliveryOrdersParams) => {
    const filter: Record<string, unknown> = {
      deliveryDate,
      deliveryType: "store_pickup",
      deliveryTaskId: null,
      orderStatus: {
        $nin: [
          OrderStatus.Cancelled,
          OrderStatus.Delivered,
          OrderStatus.PickedUp,
        ],
      },
    };

    if (deliveryArea) filter.deliveryArea = deliveryArea;
    if (deliveryWindow) filter.deliveryWindow = deliveryWindow;

    return this.orderRepository.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: {
        select: "-meals -__v -updatedAt -paymentIntentId",
        populate: [{ path: "saleTransactionId", select: "customerName" }],
      },
    });
  };

  // ============ Rider Profile Methods ============
  getAvailableRiders = async ({
    deliveryArea,
    deliveryWindow,
    isActive = true,
  }: RiderFilterTypeParams) => {
    const filter: Record<string, unknown> = { isActive };
    if (deliveryArea) filter.deliveryAreas = { $in: [deliveryArea] };
    if (deliveryWindow) filter.availableWindows = { $in: [deliveryWindow] };

    const riders = await this.riderProfileCrud.findAllDataInCollection({
      filter,
      options: {
        populate: "userId",
      },
    });

    // Filter out any rider profiles whose user account no longer exists
    return (riders as any[]).filter((r) => r.userId !== null);
  };

  getAvailableRidersForOptions = async ({
    deliveryArea,
    deliveryWindow,
    isActive = true,
  }: RiderFilterTypeParams) => {
    const options = {
      select: "userId riderName",
      lean: true,
    };

    const filter: Record<string, unknown> = { isActive };
    if (deliveryArea) filter.deliveryAreas = { $in: [deliveryArea] };
    if (deliveryWindow) filter.availableWindows = { $in: [deliveryWindow] };

    const riders = await this.riderProfileCrud.findAllDataInCollection({
      filter,
      options,
    });

    return riders;
  };

  createRiderProfile = async (data: {
    userId: string;
    deliveryAreas: string[];
    availableWindows: string[];
    vehicleType?: string;
    vehiclePlateNumber?: string;
    phoneNumber?: string;
    riderName: string;
  }) => {
    // Verify user exists and is a rider
    const user = await mongoose.model("User").findById(data.userId);
    appAssert(user, NOT_FOUND, "User not found", AppErrorCode.RIDER_NOT_FOUND);
    appAssert(user.role === "rider", BAD_REQUEST, "User must have rider role");

    return this.riderProfileRepository.create({
      userId: new mongoose.Types.ObjectId(data.userId),
      deliveryAreas: data.deliveryAreas,
      availableWindows: data.availableWindows,
      vehicleType: data.vehicleType ?? "",
      vehiclePlateNumber: data.vehiclePlateNumber ?? "",
      phoneNumber: data.phoneNumber ?? "",
      isActive: true,
      riderName: data.riderName,
    });
  };

  updateRiderProfile = async (
    userId: string,
    data: {
      deliveryAreas?: string[];
      availableWindows?: string[];
      vehicleType?: string;
      vehiclePlateNumber?: string;
      phoneNumber?: string;
      isActive?: boolean;
    },
  ) => {
    const profile = await this.riderProfileCrud.findOne({
      filter: { userId: new mongoose.Types.ObjectId(userId) },
    });

    appAssert(
      profile,
      NOT_FOUND,
      "Rider profile not found",
      AppErrorCode.RIDER_NOT_FOUND,
    );

    return this.riderProfileCrud.findByIdAndUpdate({
      id: profile._id.toString(),
      update: data,
      options: { new: true },
    });
  };

  getRiderTaskStats = async ({
    riderId,
    deliveryDate,
  }: {
    riderId: string;
    deliveryDate?: string;
  }) => {
    const result = await this.deliveryTaskRepository.getRiderTaskStatsCounts({
      riderId,
      deliveryDate,
    });

    const stats = {
      assigned: 0,
      outForDelivery: 0,
      completed: 0,
      onHold: 0,
      pending: 0,
      cancelled: 0,
    };

    for (const row of result) {
      switch (row._id) {
        case DeliveryTaskStatus.Assigned:
          stats.assigned = row.count;
          break;
        case DeliveryTaskStatus.OutForDelivery:
          stats.outForDelivery = row.count;
          break;
        case DeliveryTaskStatus.Completed:
          stats.completed = row.count;
          break;
        case DeliveryTaskStatus.OnHold:
          stats.onHold = row.count;
          break;
        case DeliveryTaskStatus.Pending:
          stats.pending = row.count;
          break;
        case DeliveryTaskStatus.Cancelled:
          stats.cancelled = row.count;
          break;
      }
    }

    return stats;
  };

  getRiderTasks = async ({
    riderId,
    deliveryDate,
    pageIndex,
    pageSize,
  }: {
    riderId: string;
    deliveryDate?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    const filter: Record<string, unknown> = {
      assignedRiderId: new mongoose.Types.ObjectId(riderId),
      taskStatus: {
        $nin: [DeliveryTaskStatus.Completed, DeliveryTaskStatus.Cancelled],
      },
    };

    if (deliveryDate) filter.deliveryDate = deliveryDate;

    const options = {
      populate: [
        {
          path: "addressId",
          select: "fullName line1 city state postalCode email phone",
        },
      ],
    };

    return this.deliveryTaskCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      options,
      sort: { routeSequence: 1, deliveryDate: 1, deliveryWindow: 1 },
    });
  };

  getRiderCompletedTasks = async ({
    riderId,
    deliveryDate,
    pageIndex,
    pageSize,
  }: {
    riderId: string;
    deliveryDate?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    const filter: Record<string, unknown> = {
      assignedRiderId: new mongoose.Types.ObjectId(riderId),
      taskStatus: DeliveryTaskStatus.Completed,
    };

    if (deliveryDate) filter.deliveryDate = deliveryDate;

    const options = {
      populate: [
        {
          path: "addressId",
          select: "fullName line1 city state postalCode email phone",
        },
      ],
    };

    return this.deliveryTaskCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      options,
      sort: { completedAt: -1 },
    });
  };

  getRiderProfileById = async (id: string | mongoose.Types.ObjectId) => {
    const rider = await this.riderProfileCrud.findById({
      id,
      options: {
        lean: true,
        select: "-__v -createdAt -updatedAt",
      },
    });

    appAssert(rider, BAD_REQUEST, "Rider profile not found.");

    return rider;
  };

  getRiderProfileByUserId = async (
    userId: string | mongoose.Types.ObjectId,
  ) => {
    const rider = await this.riderProfileCrud.findOne({
      filter: { userId },
      options: {
        lean: true,
        select: "-__v -createdAt -updatedAt",
      },
    });

    appAssert(rider, BAD_REQUEST, "Rider profile not found for this user.");

    return rider;
  };

  // ============ Route Optimizer Methods ============

  /**
   * Get all delivery tasks for a specific date/area/window for route optimization.
   * Returns tasks with coordinates for map display.
   */
  getTasksForRouteOptimizer = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
    assignedRiderId,
  }: {
    deliveryDate: string;
    deliveryArea: string;
    deliveryWindow: string;
    assignedRiderId?: string;
  }) => {
    const filter: Record<string, unknown> = {
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      taskStatus: {
        $nin: [
          DeliveryTaskStatus.Completed,
          DeliveryTaskStatus.Cancelled,
          DeliveryTaskStatus.OnHold,
        ],
      },
    };

    if (assignedRiderId) {
      filter.assignedRiderId = new mongoose.Types.ObjectId(assignedRiderId);
    }

    const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
      filter,
      options: {
        lean: true,
        select:
          "_id orderIds addressId userId deliveryArea deliveryWindow deliveryDate assignedRiderId taskStatus notes mealPlanName mealsPerDay calories coordinates routeSequence",
        populate: [
          {
            path: "addressId",
            select: "fullName line1 city state postalCode email phone",
          },
        ],
        sort: { routeSequence: 1, createdAt: 1 },
      },
    });

    // Separate tasks with and without coordinates
    const tasksWithCoordinates = tasks.filter(
      (task) =>
        task.coordinates &&
        task.coordinates.latitude !== null &&
        task.coordinates.longitude !== null,
    );

    const tasksWithoutCoordinates = tasks.filter(
      (task) =>
        !task.coordinates ||
        task.coordinates.latitude === null ||
        task.coordinates.longitude === null,
    );

    return {
      tasksWithCoordinates,
      tasksWithoutCoordinates,
      totalCount: tasks.length,
    };
  };

  /**
   * Update route sequences for multiple tasks atomically.
   * Used by the route optimizer after drag-and-drop reordering.
   */
  updateTaskSequences = async (
    sequences: Array<{ taskId: string; routeSequence: number }>,
  ) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      // Validate all tasks exist
      const taskIds = sequences.map(
        (s) => new mongoose.Types.ObjectId(s.taskId),
      );
      const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
        filter: { _id: { $in: taskIds } },
        options: { session, lean: true },
      });

      appAssert(
        tasks.length === sequences.length,
        NOT_FOUND,
        "Some delivery tasks were not found",
        AppErrorCode.DELIVERY_TASK_NOT_FOUND,
      );

      // Update each task's routeSequence
      const bulkOps = sequences.map((seq) => ({
        updateOne: {
          filter: { _id: new mongoose.Types.ObjectId(seq.taskId) },
          update: { $set: { routeSequence: seq.routeSequence } },
        },
      }));

      await this.deliveryTaskRepository.bulkWrite({
        operations: bulkOps,
        options: { session: session as any },
      });

      // Return updated tasks sorted by new sequence
      const updatedTasks = await this.deliveryTaskCrud.findAllDataInCollection({
        filter: { _id: { $in: taskIds } },
        options: {
          session,
          lean: true,
          sort: { routeSequence: 1 },
          populate: [
            {
              path: "addressId",
              select: "fullName line1 city state postalCode email phone",
            },
          ],
        },
      });

      return updatedTasks;
    });
  };

  /**
   * Create delivery tasks from grouping WITHOUT assigning a rider.
   * This is used in the route optimizer flow:
   * 1. Create tasks (unassigned)
   * 2. Arrange sequence on map
   * 3. Assign rider after sequencing
   */
  createDeliveryTasksWithoutRider = async ({
    deliveryDate,
    deliveryArea,
    deliveryWindow,
  }: {
    deliveryDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
  }) => {
    // Reuse the existing method but explicitly pass riderId as undefined
    return this.createDeliveryTasksFromGrouping({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      riderId: undefined,
    });
  };

  /**
   * Assign rider to multiple tasks and optionally update their sequences.
   * Used after route optimization is complete.
   */
  assignRiderWithSequences = async ({
    taskIds,
    riderId,
    sequences,
  }: {
    taskIds: string[];
    riderId: string;
    sequences?: Array<{ taskId: string; routeSequence: number }>;
  }) => {
    return this.deliveryTaskCrud.withTransaction(async (session) => {
      // First update sequences if provided
      if (sequences && sequences.length > 0) {
        const bulkOps = sequences.map((seq) => ({
          updateOne: {
            filter: { _id: new mongoose.Types.ObjectId(seq.taskId) },
            update: { $set: { routeSequence: seq.routeSequence } },
          },
        }));

        await this.deliveryTaskRepository.bulkWrite({
          operations: bulkOps,
          options: { session: session as any },
        });
      }

      // Then assign rider to tasks
      await this.assignRiderToMultipleTask(
        { taskIds, riderId, skipValidation: true },
        session,
      );

      // Return updated tasks
      const updatedTasks = await this.deliveryTaskCrud.findAllDataInCollection({
        filter: {
          _id: { $in: taskIds.map((id) => new mongoose.Types.ObjectId(id)) },
        },
        options: {
          session,
          lean: true,
          sort: { routeSequence: 1 },
          populate: [
            {
              path: "addressId",
              select: "fullName line1 city state postalCode email phone",
            },
          ],
        },
      });

      return updatedTasks;
    });
  };

  // ============ GPS Tracking Methods ============

  /**
   * Start rider shift - sets rider as online and starts tracking
   */
  startRiderShift = async (userId: string) => {
    const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
      filter: { userId: new mongoose.Types.ObjectId(userId) },
      update: {
        $set: {
          isOnline: true,
          trackingStartedAt: new Date(),
        },
      },
    });

    appAssert(riderProfile, NOT_FOUND, "Rider profile not found");

    return riderProfile;
  };

  /**
   * End rider shift - sets rider as offline and clears live tracking data.
   * lastLocationUpdate and trackingStartedAt are intentionally preserved so
   * the admin roster can show when the rider was last seen and last on shift.
   */
  endRiderShift = async (userId: string) => {
    const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
      filter: { userId: new mongoose.Types.ObjectId(userId) },
      update: {
        $set: {
          isOnline: false,
          currentLocation: null,
        },
      },
    });

    appAssert(riderProfile, NOT_FOUND, "Rider profile not found");

    return riderProfile;
  };

  /**
   * Update rider location - called periodically by mobile app
   */
  updateRiderLocation = async ({
    userId,
    latitude,
    longitude,
    accuracy,
    speed,
    heading,
  }: {
    userId: string;
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
  }) => {
    const now = new Date();

    const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
      filter: {
        userId: new mongoose.Types.ObjectId(userId),
        isOnline: true, // Only update if rider is online
      },
      update: {
        $set: {
          currentLocation: {
            latitude,
            longitude,
            timestamp: now,
            accuracy: accuracy ?? null,
            speed: speed ?? null,
            heading: heading ?? null,
          },
          lastLocationUpdate: now,
        },
      },
    });

    appAssert(
      riderProfile,
      BAD_REQUEST,
      "Rider is not online or profile not found",
    );

    return riderProfile;
  };

  /**
   * Get all online riders with their current locations
   */
  getOnlineRiders = async (deliveryArea?: string) => {
    const filter: Record<string, unknown> = {
      isOnline: true,
      isActive: true,
    };

    if (deliveryArea) {
      filter.deliveryAreas = { $in: [deliveryArea] };
    }

    return this.riderProfileRepository.findAllDataInCollection({
      filter,
      options: {
        populate: { path: "userId", select: "email firstName lastName" },
        lean: true,
      },
    });
  };

  /**
   * Get rider's current shift status
   */
  getRiderShiftStatus = async (userId: string) => {
    const riderProfile = await this.riderProfileCrud.findOne({
      filter: { userId: new mongoose.Types.ObjectId(userId) },
      options: {
        select:
          "isOnline currentLocation lastLocationUpdate trackingStartedAt riderName",
        lean: true,
      },
    });

    appAssert(riderProfile, NOT_FOUND, "Rider profile not found");

    return riderProfile;
  };
}
