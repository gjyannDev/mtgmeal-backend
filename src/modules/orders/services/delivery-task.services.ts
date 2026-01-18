import mongoose from "mongoose";
import BaseService from "@/shared/BaseService";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import RiderProfileRepository from "../repository/rider-profile.repository";
import OrderRepository from "../repository/order.repository";
import {
  AssignRiderToMultipleTaskParams,
  AssignRiderToTaskParams,
  CreateDeliveryTasksFromGroupingParams,
  DeliveryTaskStatus,
  IDeliveryTaskDocument,
  IRiderProfileDocument,
  RiderFilterTypeParams,
  UnassignedDeliveryOrdersParams,
} from "../types/delivery-task.types";
import { OrderStatus } from "../types/orders.types";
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

    console.log(deliveryDate);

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
      const addressResult = await mongoose
        .model("Address")
        .findOne({
          userId: firstOrder.userId,
          city: firstOrder.deliveryArea,
        })
        .session(session);

      // Create delivery task
      const deliveryTask = await this.deliveryTaskRepository.create(
        {
          orderIds: orderIds.map((id) => new mongoose.Types.ObjectId(id)),
          addressId: addressResult?._id
            ? new mongoose.Types.ObjectId(addressResult._id.toString())
            : new mongoose.Types.ObjectId(),
          userId: new mongoose.Types.ObjectId(firstOrder.userId.toString()),
          deliveryArea: firstOrder.deliveryArea,
          deliveryWindow: firstOrder.deliveryWindow,
          deliveryDate: firstOrder.deliveryDate,
          assignedRiderId: null,
          taskStatus: DeliveryTaskStatus.Pending,
          notes: "",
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

      console.log(groupedOrders);

      if (groupedOrders.length === 0) {
        return { createdTasks: 0, tasks: [] };
      }

      const tasks = [];

      for (const group of groupedOrders) {
        // Attempt to reserve orders for this group using a temporary reservation id.
        const reservationId = new mongoose.Types.ObjectId();

        const candidateIds = (group.orderIds || []).map((id: any) =>
          id instanceof mongoose.Types.ObjectId
            ? id
            : new mongoose.Types.ObjectId(id),
        );

        if (candidateIds.length === 0) continue;

        // Atomically mark available orders with the reservationId (only those where deliveryTaskId is still null)
        await this.orderRepository.updateMany({
          filter: { _id: { $in: candidateIds }, deliveryTaskId: null },
          update: { $set: { deliveryTaskId: reservationId } },
          options: { session },
        });

        // Read back orders we actually reserved
        const reservedOrders =
          await this.orderRepository.findAllDataInCollection({
            filter: {
              _id: { $in: candidateIds },
              deliveryTaskId: reservationId,
            },
            options: { session },
          });

        if (!reservedOrders || reservedOrders.length === 0) {
          // Nothing reserved for this group (likely claimed by another process) — skip
          continue;
        }

        // Get address for the reserved orders (use group's user + area)
        const addressResult = await this.addressCrud.findOne({
          filter: {
            userId: group.key.userId,
            city: group.key.deliveryArea,
          },
          options: {
            session,
          },
        });

        // Create task using only the reserved orders
        const task = await this.deliveryTaskRepository.create(
          {
            orderIds: reservedOrders.map(
              (o) => new mongoose.Types.ObjectId(o._id.toString()),
            ),
            addressId: addressResult?._id
              ? new mongoose.Types.ObjectId(addressResult._id.toString())
              : new mongoose.Types.ObjectId(),
            userId: new mongoose.Types.ObjectId(group.key.userId),
            deliveryArea: group.key.deliveryArea,
            deliveryWindow: group.key.deliveryWindow,
            deliveryDate: group.key.deliveryDate,
            assignedRiderId: null,
            taskStatus: DeliveryTaskStatus.Pending,
            notes: "",
          },
          session,
        );

        // Finalize orders: replace reservationId with the actual task id for the orders we reserved
        await this.orderRepository.updateMany({
          filter: {
            _id: {
              $in: reservedOrders.map(
                (o) => new mongoose.Types.ObjectId(o._id.toString()),
              ),
            },
            deliveryTaskId: reservationId,
          },
          update: { $set: { deliveryTaskId: task._id } },
          options: { session },
        });

        tasks.push(task);
      }

      console.log(tasks);

      // If riderId provided, assign all created tasks to that rider
      if (riderId) {
        const taskIds = tasks.map((t) => t._id.toString());
        await this.assignRiderToMultipleTask(
          { taskIds, riderId, skipValidation: true },
          session,
        );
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

  /**
   * Get single delivery task by ID
   */
  getDeliveryTaskById = async (taskId: string) => {
    const task = await this.deliveryTaskCrud.findById({
      id: taskId,
      options: { lean: true },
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
        const canHandle =
          await this.riderProfileRepository.canRiderHandleDelivery({
            riderId,
            deliveryArea: task.deliveryArea,
            deliveryWindow: task.deliveryWindow,
          });

        appAssert(
          canHandle,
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
          const canHandle =
            await this.riderProfileRepository.canRiderHandleDelivery({
              riderId,
              deliveryArea: task.deliveryArea,
              deliveryWindow: task.deliveryWindow,
            });

          appAssert(
            canHandle,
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
        lean: true,
      },
    });

    return riders;
  };

  getAvailableRidersForOptions = async ({
    deliveryArea,
    deliveryWindow,
    isActive = true,
  }: RiderFilterTypeParams) => {
    const options = {
      select: "_id riderName",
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

  getRiderTasks = async ({
    riderId,
    deliveryDate,
    taskStatus,
    pageIndex,
    pageSize,
  }: {
    riderId: string;
    deliveryDate?: string;
    taskStatus?: DeliveryTaskStatus;
    pageIndex: number;
    pageSize: number;
  }) => {
    const filter: Record<string, unknown> = {
      assignedRiderId: new mongoose.Types.ObjectId(riderId),
    };

    if (deliveryDate) filter.deliveryDate = deliveryDate;
    if (taskStatus) filter.taskStatus = taskStatus;

    return this.deliveryTaskCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { deliveryDate: 1, deliveryWindow: 1 },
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
    appAssert(rider, BAD_REQUEST, "Failed to get rider by id.");

    return rider;
  };
}
