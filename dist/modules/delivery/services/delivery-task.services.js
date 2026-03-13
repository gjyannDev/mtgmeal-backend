"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const delivery_task_types_1 = require("../types/delivery-task.types");
const orders_types_1 = require("../../../modules/orders/types/orders.types");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
class DeliveryTaskService {
    constructor(deliveryTaskRepository, riderProfileRepository, orderRepository, addressRepository) {
        this.deliveryTaskRepository = deliveryTaskRepository;
        this.riderProfileRepository = riderProfileRepository;
        this.orderRepository = orderRepository;
        this.addressRepository = addressRepository;
        // ============ Unassigned Orders Methods ============
        this.getGroupedUnassignedOrders = async ({ deliveryDate, deliveryArea, deliveryWindow, }) => {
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
        this.getCoordinatesFromAddress = (address) => {
            // Return coordinates from address (set by frontend map picker)
            if (address.coordinates &&
                address.coordinates.latitude !== null &&
                address.coordinates.longitude !== null) {
                return address.coordinates;
            }
            // No coordinates available - return null values
            return {
                latitude: null,
                longitude: null,
                accuracy: "none",
            };
        };
        this.getUnassignedDeliveryOrders = async ({ deliveryDate, deliveryArea, deliveryWindow, pageIndex, pageSize, }) => {
            const filter = {
                deliveryDate,
                deliveryType: "local_delivery",
                deliveryTaskId: null,
                orderStatus: {
                    $nin: [
                        orders_types_1.OrderStatus.Cancelled,
                        orders_types_1.OrderStatus.Delivered,
                        orders_types_1.OrderStatus.PickedUp,
                    ],
                },
            };
            if (deliveryArea)
                filter.deliveryArea = deliveryArea;
            if (deliveryWindow)
                filter.deliveryWindow = deliveryWindow;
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
        this.createDeliveryTask = async ({ orderIds }) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                // Validate orders exist and are eligible
                const orders = await this.orderRepository.findAllDataInCollection({
                    filter: {
                        _id: { $in: orderIds.map((id) => new mongoose_1.default.Types.ObjectId(id)) },
                        deliveryType: "delivery",
                        deliveryTaskId: null,
                    },
                    options: { session },
                });
                (0, appAssert_utils_1.default)(orders.length === orderIds.length, httpStatusCode_1.BAD_REQUEST, "Some orders are not eligible for delivery task creation", "ORDERS_ALREADY_IN_TASK" /* AppErrorCode.ORDERS_ALREADY_IN_TASK */);
                // Check all orders have same grouping key
                const firstOrder = orders[0];
                const allSameGroup = orders.every((order) => order.userId.toString() === firstOrder.userId.toString() &&
                    order.deliveryArea === firstOrder.deliveryArea &&
                    order.deliveryWindow === firstOrder.deliveryWindow &&
                    order.deliveryDate === firstOrder.deliveryDate);
                (0, appAssert_utils_1.default)(allSameGroup, httpStatusCode_1.BAD_REQUEST, "All orders must have the same user, delivery area, window, and date");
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
                    ? this.getCoordinatesFromAddress(addressResult)
                    : { latitude: null, longitude: null, accuracy: "none" };
                // Create delivery task with coordinates
                const deliveryTask = await this.deliveryTaskRepository.create({
                    orderIds: orderIds.map((id) => new mongoose_1.default.Types.ObjectId(id)),
                    addressId: addressResult._id,
                    userId: new mongoose_1.default.Types.ObjectId(firstOrder.userId.toString()),
                    deliveryArea: firstOrder.deliveryArea,
                    deliveryWindow: firstOrder.deliveryWindow,
                    deliveryDate: firstOrder.deliveryDate,
                    assignedRiderId: null,
                    taskStatus: delivery_task_types_1.DeliveryTaskStatus.Pending,
                    notes: "",
                    coordinates,
                    routeSequence: null,
                }, session);
                // Update orders with delivery task reference
                await this.orderRepository.updateMany({
                    filter: {
                        _id: { $in: orderIds.map((id) => new mongoose_1.default.Types.ObjectId(id)) },
                    },
                    update: { $set: { deliveryTaskId: deliveryTask._id } },
                    options: { session },
                });
                return deliveryTask;
            });
        };
        this.createDeliveryTasksFromGrouping = async ({ deliveryDate, deliveryArea, deliveryWindow, riderId, }) => {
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
                    const candidateIds = (group.orderIds || []).map((id) => id instanceof mongoose_1.default.Types.ObjectId
                        ? id
                        : new mongoose_1.default.Types.ObjectId(id));
                    if (candidateIds.length === 0)
                        continue;
                    const userId = new mongoose_1.default.Types.ObjectId(group.key.userId);
                    const assignedRiderId = riderId
                        ? new mongoose_1.default.Types.ObjectId(riderId)
                        : null;
                    // Fetch the address to get coordinates
                    let coordinates = {
                        latitude: null,
                        longitude: null,
                        accuracy: "none",
                    };
                    if (group.key.addressId) {
                        const address = await this.addressCrud.findOne({
                            filter: {
                                _id: new mongoose_1.default.Types.ObjectId(group.key.addressId),
                            },
                            options: { session },
                        });
                        if (address) {
                            coordinates = this.getCoordinatesFromAddress(address);
                        }
                    }
                    try {
                        // Try to create the task - will fail if duplicate exists
                        const task = await this.deliveryTaskRepository.create({
                            orderIds: candidateIds,
                            userId,
                            addressId: group.key.addressId,
                            deliveryArea: group.key.deliveryArea,
                            deliveryWindow: group.key.deliveryWindow,
                            deliveryDate: group.key.deliveryDate,
                            assignedRiderId,
                            taskStatus: delivery_task_types_1.DeliveryTaskStatus.Pending,
                            notes: group.customerNotes,
                            mealPlanName: group.mealPlanName,
                            mealsPerDay: group.mealsPerDay,
                            calories: group.calories,
                            coordinates,
                            routeSequence: null,
                        }, session);
                        // Link orders to this task atomically
                        const updateResult = await this.orderRepository.updateMany({
                            filter: {
                                _id: { $in: candidateIds },
                                deliveryTaskId: null,
                            },
                            update: { $set: { deliveryTaskId: task._id } },
                            options: { session },
                        });
                        console.log(`Task ${task._id}: claimed ${updateResult?.modifiedCount || 0} orders`);
                        // include the newly created task in the tasks list
                        tasks.push(task);
                    }
                    catch (error) {
                        // Duplicate key error (code 11000) - task already exists
                        if (error.code === 11000) {
                            console.log(`Task already exists for user ${userId}, area ${group.key.deliveryArea}, window ${group.key.deliveryWindow}`);
                            // Find the existing task
                            const existingTask = await this.deliveryTaskRepository.findOne({
                                filter: {
                                    userId,
                                    deliveryArea: group.key.deliveryArea,
                                    deliveryWindow: group.key.deliveryWindow,
                                    deliveryDate: group.key.deliveryDate,
                                    taskStatus: {
                                        $nin: [
                                            delivery_task_types_1.DeliveryTaskStatus.Completed,
                                            delivery_task_types_1.DeliveryTaskStatus.Cancelled,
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
                        }
                        else {
                            // Re-throw unexpected errors
                            throw error;
                        }
                    }
                }
                console.log(`Created/found ${tasks.length} tasks`);
                // If riderId is provided, assign only to tasks that are in Pending status
                if (riderId && tasks.length > 0) {
                    const pendingTaskIds = tasks
                        .filter((t) => t.taskStatus === delivery_task_types_1.DeliveryTaskStatus.Pending)
                        .map((t) => t._id.toString());
                    if (pendingTaskIds.length > 0) {
                        console.log(`Assigning rider to ${pendingTaskIds.length} pending tasks`);
                        await this.assignRiderToMultipleTask({ taskIds: pendingTaskIds, riderId, skipValidation: true }, session);
                    }
                }
                return { createdTasks: tasks.length, tasks };
            });
        };
        this.getDeliveryTasks = async ({ deliveryDate, deliveryArea, deliveryWindow, taskStatus, assignedRiderId, pageIndex, pageSize, }) => {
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
        this.getDeliveryTaskById = async (taskId) => {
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
            (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
            return task;
        };
        // ============ Rider Assignment Methods ============
        this.assignRiderToTask = async ({ taskId, riderId, skipValidation = false, }) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                const task = await this.deliveryTaskCrud.findById({
                    id: taskId,
                    options: { lean: false },
                });
                (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
                (0, appAssert_utils_1.default)(task.taskStatus === delivery_task_types_1.DeliveryTaskStatus.Pending, httpStatusCode_1.BAD_REQUEST, "Task is already assigned or in progress", "DELIVERY_TASK_ALREADY_ASSIGNED" /* AppErrorCode.DELIVERY_TASK_ALREADY_ASSIGNED */);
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
                    (0, appAssert_utils_1.default)(rider, httpStatusCode_1.BAD_REQUEST, "Rider cannot handle deliveries in this area/window", "RIDER_CANNOT_HANDLE_DELIVERY" /* AppErrorCode.RIDER_CANNOT_HANDLE_DELIVERY */);
                }
                // Update task
                const updatedTask = await this.deliveryTaskCrud.findByIdAndUpdate({
                    id: taskId,
                    update: {
                        assignedRiderId: new mongoose_1.default.Types.ObjectId(riderId),
                        taskStatus: delivery_task_types_1.DeliveryTaskStatus.Assigned,
                    },
                    options: { session, new: true },
                });
                // Update order statuses
                await this.orderRepository.updateMany({
                    filter: { _id: { $in: task.orderIds } },
                    update: { $set: { orderStatus: orders_types_1.OrderStatus.Assigned } },
                    options: { session },
                });
                return updatedTask;
            });
        };
        this.assignRiderToMultipleTask = async ({ taskIds, riderId, skipValidation }, externalSession) => {
            const run = async (session) => {
                const objectIds = taskIds.map((id) => new mongoose_1.default.Types.ObjectId(id));
                // Fetch tasks
                const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
                    filter: { _id: { $in: objectIds } },
                    options: { lean: false, session },
                });
                console.log("TASK", tasks);
                (0, appAssert_utils_1.default)(tasks.length === taskIds.length, httpStatusCode_1.NOT_FOUND, "Some delivery tasks were not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
                // Ensure all tasks are pending
                for (const task of tasks) {
                    (0, appAssert_utils_1.default)(task.taskStatus === delivery_task_types_1.DeliveryTaskStatus.Pending, httpStatusCode_1.BAD_REQUEST, "All tasks must be in Pending status to assign", "DELIVERY_TASK_ALREADY_ASSIGNED" /* AppErrorCode.DELIVERY_TASK_ALREADY_ASSIGNED */);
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
                        (0, appAssert_utils_1.default)(rider, httpStatusCode_1.BAD_REQUEST, "Rider cannot handle deliveries in one of the task's area/window", "RIDER_CANNOT_HANDLE_DELIVERY" /* AppErrorCode.RIDER_CANNOT_HANDLE_DELIVERY */);
                    }
                }
                // Assign rider to tasks and update status
                await this.deliveryTaskCrud.updateMany({
                    filter: { _id: { $in: objectIds } },
                    update: {
                        assignedRiderId: new mongoose_1.default.Types.ObjectId(riderId),
                        taskStatus: delivery_task_types_1.DeliveryTaskStatus.Assigned,
                    },
                    options: { session },
                });
                // Update all orders in these tasks to Assigned
                const allOrderIds = tasks.flatMap((t) => t.orderIds || []);
                if (allOrderIds.length > 0) {
                    await this.orderRepository.updateMany({
                        filter: { _id: { $in: allOrderIds } },
                        update: { $set: { orderStatus: orders_types_1.OrderStatus.Assigned } },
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
            if (externalSession)
                return run(externalSession);
            return this.deliveryTaskCrud.withTransaction(async (session) => run(session));
        };
        this.unassignRiderFromTask = async (taskId) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                const task = await this.deliveryTaskCrud.findById({
                    id: taskId,
                    options: { lean: false },
                });
                (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
                (0, appAssert_utils_1.default)(task.taskStatus === delivery_task_types_1.DeliveryTaskStatus.Assigned, httpStatusCode_1.BAD_REQUEST, "Can only unassign from assigned tasks");
                const updatedTask = await this.deliveryTaskCrud.findByIdAndUpdate({
                    id: taskId,
                    update: {
                        assignedRiderId: null,
                        taskStatus: delivery_task_types_1.DeliveryTaskStatus.Pending,
                    },
                    options: { session, new: true },
                });
                // Revert order statuses
                await this.orderRepository.updateMany({
                    filter: { _id: { $in: task.orderIds } },
                    update: { $set: { orderStatus: orders_types_1.OrderStatus.Prepared } },
                    options: { session },
                });
                return updatedTask;
            });
        };
        // ============ Status Update Methods ============
        this.updateTaskStatus = async ({ taskId, status, }) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                const task = await this.deliveryTaskCrud.findById({
                    id: taskId,
                    options: { lean: false },
                });
                (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
                // Validate status transitions
                const validTransitions = {
                    [delivery_task_types_1.DeliveryTaskStatus.Pending]: [
                        delivery_task_types_1.DeliveryTaskStatus.Assigned,
                        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
                    ],
                    [delivery_task_types_1.DeliveryTaskStatus.Assigned]: [
                        delivery_task_types_1.DeliveryTaskStatus.OutForDelivery,
                        delivery_task_types_1.DeliveryTaskStatus.Pending,
                        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
                    ],
                    [delivery_task_types_1.DeliveryTaskStatus.OutForDelivery]: [
                        delivery_task_types_1.DeliveryTaskStatus.Completed,
                        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
                    ],
                    [delivery_task_types_1.DeliveryTaskStatus.Completed]: [],
                    [delivery_task_types_1.DeliveryTaskStatus.Cancelled]: [],
                    [delivery_task_types_1.DeliveryTaskStatus.OnHold]: [],
                };
                (0, appAssert_utils_1.default)(validTransitions[task.taskStatus].includes(status), httpStatusCode_1.BAD_REQUEST, `Cannot transition from ${task.taskStatus} to ${status}`, "INVALID_STATUS_TRANSITION" /* AppErrorCode.INVALID_STATUS_TRANSITION */);
                // Map task status to order status
                const orderStatusMap = {
                    [delivery_task_types_1.DeliveryTaskStatus.Pending]: orders_types_1.OrderStatus.Prepared,
                    [delivery_task_types_1.DeliveryTaskStatus.Assigned]: orders_types_1.OrderStatus.Assigned,
                    [delivery_task_types_1.DeliveryTaskStatus.OutForDelivery]: orders_types_1.OrderStatus.OutForDelivery,
                    [delivery_task_types_1.DeliveryTaskStatus.Completed]: orders_types_1.OrderStatus.Delivered,
                    [delivery_task_types_1.DeliveryTaskStatus.Cancelled]: orders_types_1.OrderStatus.Cancelled,
                    [delivery_task_types_1.DeliveryTaskStatus.OnHold]: orders_types_1.OrderStatus.OnHold,
                };
                const updateData = { taskStatus: status };
                if (status === delivery_task_types_1.DeliveryTaskStatus.Completed) {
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
        this.markOrderAsPickedUp = async (orderId) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                const order = await this.orderRepository.findById({
                    id: orderId,
                    options: { lean: false },
                });
                (0, appAssert_utils_1.default)(order, httpStatusCode_1.NOT_FOUND, "Order not found");
                (0, appAssert_utils_1.default)(order.deliveryType === "pickup", httpStatusCode_1.BAD_REQUEST, "Only pickup orders can be marked as picked up");
                (0, appAssert_utils_1.default)(order.orderStatus === orders_types_1.OrderStatus.Prepared, httpStatusCode_1.BAD_REQUEST, "Order must be in Prepared status to be picked up");
                const updatedOrder = await this.orderRepository.findByIdAndUpdate({
                    id: orderId,
                    update: { orderStatus: orders_types_1.OrderStatus.PickedUp },
                    options: { session, new: true },
                });
                return updatedOrder;
            });
        };
        this.markMultipleOrdersAsPickedUp = async (orderIds) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                const orders = await this.orderRepository.findAllDataInCollection({
                    filter: { _id: { $in: orderIds } },
                    options: { lean: false, session },
                });
                (0, appAssert_utils_1.default)(orders.length === orderIds.length, httpStatusCode_1.NOT_FOUND, "Some orders were not found");
                for (const order of orders) {
                    (0, appAssert_utils_1.default)(order.deliveryType === "store_pickup", httpStatusCode_1.BAD_REQUEST, `Order is not a pickup order`);
                    (0, appAssert_utils_1.default)(order.orderStatus === orders_types_1.OrderStatus.Prepared, httpStatusCode_1.BAD_REQUEST, `Order must be in Prepared status`);
                }
                await this.orderRepository.updateMany({
                    filter: { _id: { $in: orderIds } },
                    update: { orderStatus: orders_types_1.OrderStatus.PickedUp },
                    options: { session },
                });
                const updatedOrders = await this.orderRepository.findAllDataInCollection({
                    filter: { _id: { $in: orderIds } },
                    options: { session, lean: true },
                });
                return updatedOrders;
            });
        };
        this.getUnassignedPickUpOrders = async ({ deliveryDate, deliveryArea, deliveryWindow, pageIndex, pageSize, }) => {
            const filter = {
                deliveryDate,
                deliveryType: "store_pickup",
                deliveryTaskId: null,
                orderStatus: {
                    $nin: [
                        orders_types_1.OrderStatus.Cancelled,
                        orders_types_1.OrderStatus.Delivered,
                        orders_types_1.OrderStatus.PickedUp,
                    ],
                },
            };
            if (deliveryArea)
                filter.deliveryArea = deliveryArea;
            if (deliveryWindow)
                filter.deliveryWindow = deliveryWindow;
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
        this.getAvailableRiders = async ({ deliveryArea, deliveryWindow, isActive = true, }) => {
            const filter = { isActive };
            if (deliveryArea)
                filter.deliveryAreas = { $in: [deliveryArea] };
            if (deliveryWindow)
                filter.availableWindows = { $in: [deliveryWindow] };
            const riders = await this.riderProfileCrud.findAllDataInCollection({
                filter,
                options: {
                    populate: "userId",
                },
            });
            // Filter out any rider profiles whose user account no longer exists
            return riders.filter((r) => r.userId !== null);
        };
        this.getAvailableRidersForOptions = async ({ deliveryArea, deliveryWindow, isActive = true, }) => {
            const options = {
                select: "userId riderName",
                lean: true,
            };
            const filter = { isActive };
            if (deliveryArea)
                filter.deliveryAreas = { $in: [deliveryArea] };
            if (deliveryWindow)
                filter.availableWindows = { $in: [deliveryWindow] };
            const riders = await this.riderProfileCrud.findAllDataInCollection({
                filter,
                options,
            });
            return riders;
        };
        this.createRiderProfile = async (data) => {
            // Verify user exists and is a rider
            const user = await mongoose_1.default.model("User").findById(data.userId);
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found", "RIDER_NOT_FOUND" /* AppErrorCode.RIDER_NOT_FOUND */);
            (0, appAssert_utils_1.default)(user.role === "rider", httpStatusCode_1.BAD_REQUEST, "User must have rider role");
            return this.riderProfileRepository.create({
                userId: new mongoose_1.default.Types.ObjectId(data.userId),
                deliveryAreas: data.deliveryAreas,
                availableWindows: data.availableWindows,
                vehicleType: data.vehicleType ?? "",
                vehiclePlateNumber: data.vehiclePlateNumber ?? "",
                phoneNumber: data.phoneNumber ?? "",
                isActive: true,
                riderName: data.riderName,
            });
        };
        this.updateRiderProfile = async (userId, data) => {
            const profile = await this.riderProfileCrud.findOne({
                filter: { userId: new mongoose_1.default.Types.ObjectId(userId) },
            });
            (0, appAssert_utils_1.default)(profile, httpStatusCode_1.NOT_FOUND, "Rider profile not found", "RIDER_NOT_FOUND" /* AppErrorCode.RIDER_NOT_FOUND */);
            return this.riderProfileCrud.findByIdAndUpdate({
                id: profile._id.toString(),
                update: data,
                options: { new: true },
            });
        };
        this.getRiderTaskStats = async ({ riderId, deliveryDate, }) => {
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
                    case delivery_task_types_1.DeliveryTaskStatus.Assigned:
                        stats.assigned = row.count;
                        break;
                    case delivery_task_types_1.DeliveryTaskStatus.OutForDelivery:
                        stats.outForDelivery = row.count;
                        break;
                    case delivery_task_types_1.DeliveryTaskStatus.Completed:
                        stats.completed = row.count;
                        break;
                    case delivery_task_types_1.DeliveryTaskStatus.OnHold:
                        stats.onHold = row.count;
                        break;
                    case delivery_task_types_1.DeliveryTaskStatus.Pending:
                        stats.pending = row.count;
                        break;
                    case delivery_task_types_1.DeliveryTaskStatus.Cancelled:
                        stats.cancelled = row.count;
                        break;
                }
            }
            return stats;
        };
        this.getRiderTasks = async ({ riderId, deliveryDate, pageIndex, pageSize, }) => {
            const filter = {
                assignedRiderId: new mongoose_1.default.Types.ObjectId(riderId),
                taskStatus: {
                    $nin: [delivery_task_types_1.DeliveryTaskStatus.Completed, delivery_task_types_1.DeliveryTaskStatus.Cancelled],
                },
            };
            if (deliveryDate)
                filter.deliveryDate = deliveryDate;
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
        this.getRiderCompletedTasks = async ({ riderId, deliveryDate, pageIndex, pageSize, }) => {
            const filter = {
                assignedRiderId: new mongoose_1.default.Types.ObjectId(riderId),
                taskStatus: delivery_task_types_1.DeliveryTaskStatus.Completed,
            };
            if (deliveryDate)
                filter.deliveryDate = deliveryDate;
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
        this.getRiderProfileById = async (id) => {
            const rider = await this.riderProfileCrud.findById({
                id,
                options: {
                    lean: true,
                    select: "-__v -createdAt -updatedAt",
                },
            });
            (0, appAssert_utils_1.default)(rider, httpStatusCode_1.BAD_REQUEST, "Rider profile not found.");
            return rider;
        };
        this.getRiderProfileByUserId = async (userId) => {
            const rider = await this.riderProfileCrud.findOne({
                filter: { userId },
                options: {
                    lean: true,
                    select: "-__v -createdAt -updatedAt",
                },
            });
            (0, appAssert_utils_1.default)(rider, httpStatusCode_1.BAD_REQUEST, "Rider profile not found for this user.");
            return rider;
        };
        // ============ Route Optimizer Methods ============
        /**
         * Get all delivery tasks for a specific date/area/window for route optimization.
         * Returns tasks with coordinates for map display.
         */
        this.getTasksForRouteOptimizer = async ({ deliveryDate, deliveryArea, deliveryWindow, assignedRiderId, }) => {
            const filter = {
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                taskStatus: {
                    $nin: [
                        delivery_task_types_1.DeliveryTaskStatus.Completed,
                        delivery_task_types_1.DeliveryTaskStatus.Cancelled,
                        delivery_task_types_1.DeliveryTaskStatus.OnHold,
                    ],
                },
            };
            if (assignedRiderId) {
                filter.assignedRiderId = new mongoose_1.default.Types.ObjectId(assignedRiderId);
            }
            const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
                filter,
                options: {
                    lean: true,
                    select: "_id orderIds addressId userId deliveryArea deliveryWindow deliveryDate assignedRiderId taskStatus notes mealPlanName mealsPerDay calories coordinates routeSequence",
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
            const tasksWithCoordinates = tasks.filter((task) => task.coordinates &&
                task.coordinates.latitude !== null &&
                task.coordinates.longitude !== null);
            const tasksWithoutCoordinates = tasks.filter((task) => !task.coordinates ||
                task.coordinates.latitude === null ||
                task.coordinates.longitude === null);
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
        this.updateTaskSequences = async (sequences) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                // Validate all tasks exist
                const taskIds = sequences.map((s) => new mongoose_1.default.Types.ObjectId(s.taskId));
                const tasks = await this.deliveryTaskCrud.findAllDataInCollection({
                    filter: { _id: { $in: taskIds } },
                    options: { session, lean: true },
                });
                (0, appAssert_utils_1.default)(tasks.length === sequences.length, httpStatusCode_1.NOT_FOUND, "Some delivery tasks were not found", "DELIVERY_TASK_NOT_FOUND" /* AppErrorCode.DELIVERY_TASK_NOT_FOUND */);
                // Update each task's routeSequence
                const bulkOps = sequences.map((seq) => ({
                    updateOne: {
                        filter: { _id: new mongoose_1.default.Types.ObjectId(seq.taskId) },
                        update: { $set: { routeSequence: seq.routeSequence } },
                    },
                }));
                await this.deliveryTaskRepository.bulkWrite({
                    operations: bulkOps,
                    options: { session: session },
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
        this.createDeliveryTasksWithoutRider = async ({ deliveryDate, deliveryArea, deliveryWindow, }) => {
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
        this.assignRiderWithSequences = async ({ taskIds, riderId, sequences, }) => {
            return this.deliveryTaskCrud.withTransaction(async (session) => {
                // First update sequences if provided
                if (sequences && sequences.length > 0) {
                    const bulkOps = sequences.map((seq) => ({
                        updateOne: {
                            filter: { _id: new mongoose_1.default.Types.ObjectId(seq.taskId) },
                            update: { $set: { routeSequence: seq.routeSequence } },
                        },
                    }));
                    await this.deliveryTaskRepository.bulkWrite({
                        operations: bulkOps,
                        options: { session: session },
                    });
                }
                // Then assign rider to tasks
                await this.assignRiderToMultipleTask({ taskIds, riderId, skipValidation: true }, session);
                // Return updated tasks
                const updatedTasks = await this.deliveryTaskCrud.findAllDataInCollection({
                    filter: {
                        _id: { $in: taskIds.map((id) => new mongoose_1.default.Types.ObjectId(id)) },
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
        this.startRiderShift = async (userId) => {
            const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
                filter: { userId: new mongoose_1.default.Types.ObjectId(userId) },
                update: {
                    $set: {
                        isOnline: true,
                        trackingStartedAt: new Date(),
                    },
                },
            });
            (0, appAssert_utils_1.default)(riderProfile, httpStatusCode_1.NOT_FOUND, "Rider profile not found");
            return riderProfile;
        };
        /**
         * End rider shift - sets rider as offline and clears live tracking data.
         * lastLocationUpdate and trackingStartedAt are intentionally preserved so
         * the admin roster can show when the rider was last seen and last on shift.
         */
        this.endRiderShift = async (userId) => {
            const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
                filter: { userId: new mongoose_1.default.Types.ObjectId(userId) },
                update: {
                    $set: {
                        isOnline: false,
                        currentLocation: null,
                    },
                },
            });
            (0, appAssert_utils_1.default)(riderProfile, httpStatusCode_1.NOT_FOUND, "Rider profile not found");
            return riderProfile;
        };
        /**
         * Update rider location - called periodically by mobile app
         */
        this.updateRiderLocation = async ({ userId, latitude, longitude, accuracy, speed, heading, }) => {
            const now = new Date();
            const riderProfile = await this.riderProfileRepository.findOneAndUpdate({
                filter: {
                    userId: new mongoose_1.default.Types.ObjectId(userId),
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
            (0, appAssert_utils_1.default)(riderProfile, httpStatusCode_1.BAD_REQUEST, "Rider is not online or profile not found");
            return riderProfile;
        };
        /**
         * Get all online riders with their current locations
         */
        this.getOnlineRiders = async (deliveryArea) => {
            const filter = {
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
        this.getRiderShiftStatus = async (userId) => {
            const riderProfile = await this.riderProfileCrud.findOne({
                filter: { userId: new mongoose_1.default.Types.ObjectId(userId) },
                options: {
                    select: "isOnline currentLocation lastLocationUpdate trackingStartedAt riderName",
                    lean: true,
                },
            });
            (0, appAssert_utils_1.default)(riderProfile, httpStatusCode_1.NOT_FOUND, "Rider profile not found");
            return riderProfile;
        };
        this.deliveryTaskCrud = new BaseService_1.default(deliveryTaskRepository);
        this.riderProfileCrud = new BaseService_1.default(riderProfileRepository);
        this.addressCrud = new BaseService_1.default(addressRepository);
    }
}
exports.default = DeliveryTaskService;
