import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import DeliveryTaskService from "../services/delivery-task.services";
import {
  GetUnassignedOrdersQuerySchema,
  GetDeliveryTasksQuerySchema,
  CreateDeliveryTaskBodySchema,
  CreateDeliveryTasksFromGroupingBodySchema,
  AssignRiderBodySchema,
  UpdateTaskStatusBodySchema,
  TaskIdParamsSchema,
  OrderIdParamsSchema,
  GetRidersQuerySchema,
  CreateRiderProfileBodySchema,
  UpdateRiderProfileBodySchema,
  GetPickUpOrdersQuerySchema,
  OrderIdsParamsSchema,
  GetRiderTasksQuerySchema,
  UpdateTaskSequencesBodySchema,
  GetTasksForRouteOptimizerQuerySchema,
  UpdateRiderLocationBodySchema,
  GetOnlineRidersQuerySchema,
  GetRiderTaskStatsQuerySchema,
} from "../delivery-task.schema";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST } from "@/constants/httpStatusCode";

export default class DeliveryBoardController {
  constructor(private readonly deliveryTaskService: DeliveryTaskService) {}

  // ============ Unassigned Orders Endpoints ============
  getGroupedUnassignedOrdersController = catchErrors(async (req, res) => {
    const result = GetUnassignedOrdersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { filter } = result.data;
    const { deliveryDate, deliveryArea, deliveryWindow } = filter;

    const groupedOrders =
      await this.deliveryTaskService.getGroupedUnassignedOrders({
        deliveryDate,
        deliveryArea,
        deliveryWindow,
      });

    return response.ok(res, groupedOrders);
  });

  getUnassignedOrdersListController = catchErrors(async (req, res) => {
    const result = GetUnassignedOrdersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { pageIndex, pageSize, filter } = result.data;
    const { deliveryDate, deliveryArea, deliveryWindow } = filter;

    const data = await this.deliveryTaskService.getUnassignedDeliveryOrders({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      pageIndex,
      pageSize,
    });

    return response.ok(res, data);
  });

  // ============ Delivery Tasks Endpoints ============
  getDeliveryTasksController = catchErrors(async (req, res) => {
    const result = GetDeliveryTasksQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { pageIndex, pageSize, filter } = result.data;
    const {
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      taskStatus,
      assignedRiderId,
    } = filter;

    const data = await this.deliveryTaskService.getDeliveryTasks({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      taskStatus,
      assignedRiderId,
      pageIndex,
      pageSize,
    });

    return response.ok(res, data);
  });

  getDeliveryTaskByIdController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const task = await this.deliveryTaskService.getDeliveryTaskById(
      paramsResult.data.taskId,
    );

    return response.ok(res, task);
  });

  createDeliveryTaskController = catchErrors(async (req, res) => {
    const result = CreateDeliveryTaskBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const task = await this.deliveryTaskService.createDeliveryTask({
      orderIds: result.data.orderIds,
    });

    return response.created(res, task);
  });

  createDeliveryTasksFromGroupingController = catchErrors(async (req, res) => {
    const result = CreateDeliveryTasksFromGroupingBodySchema.safeParse(
      req.body,
    );
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const { deliveryDate, deliveryArea, deliveryWindow } = result.data;

    const data = await this.deliveryTaskService.createDeliveryTasksFromGrouping(
      {
        deliveryDate,
        deliveryArea,
        deliveryWindow,
      },
    );

    return response.created(res, data);
  });

  // ============ Rider Assignment Endpoints ============
  assignRiderController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const bodyResult = AssignRiderBodySchema.safeParse(req.body);
    appAssert(bodyResult.success, BAD_REQUEST, "Invalid request body");

    // Check if skipValidation is requested (admin override)
    const skipValidation = req.query.skipValidation === "true";

    const task = await this.deliveryTaskService.assignRiderToTask({
      taskId: paramsResult.data.taskId,
      riderId: bodyResult.data.riderId,
      skipValidation,
    });

    return response.ok(res, task);
  });

  assignRiderToMultipleTaskController = catchErrors(async (req, res) => {
    const body = req.body;
    appAssert(body, BAD_REQUEST, "Invalid request body");

    const { deliveryDate, deliveryArea, deliveryWindow, riderId } = body;

    const data = await this.deliveryTaskService.createDeliveryTasksFromGrouping(
      {
        deliveryDate,
        deliveryArea,
        deliveryWindow,
        riderId,
      },
    );

    return response.created(res, data);
  });

  unassignRiderController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const task = await this.deliveryTaskService.unassignRiderFromTask(
      paramsResult.data.taskId,
    );

    return response.ok(res, task);
  });

  // ============ Status Update Endpoints ============
  updateTaskStatusController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const bodyResult = UpdateTaskStatusBodySchema.safeParse(req.body);
    appAssert(bodyResult.success, BAD_REQUEST, "Invalid request body");

    const task = await this.deliveryTaskService.updateTaskStatus({
      taskId: paramsResult.data.taskId,
      status: bodyResult.data.status,
    });

    return response.ok(res, task);
  });

  // ============ Pickup Order Endpoints ============
  markOrderPickedUpController = catchErrors(async (req, res) => {
    const paramsResult = OrderIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid order ID");

    const order = await this.deliveryTaskService.markOrderAsPickedUp(
      paramsResult.data.orderId,
    );

    return response.ok(res, order);
  });

  markMultipleOrdersAsPickedUpController = catchErrors(async (req, res) => {
    const { orderIds } = req.body;
    appAssert(orderIds, BAD_REQUEST, "Invalid order ID's");

    const orders =
      await this.deliveryTaskService.markMultipleOrdersAsPickedUp(orderIds);

    return response.ok(res, orders);
  });

  getUnassignedPickUpOrdersController = catchErrors(async (req, res) => {
    const result = GetPickUpOrdersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { pageIndex, pageSize, filter } = result.data;
    const { deliveryDate, deliveryArea, deliveryWindow } = filter;

    const data = await this.deliveryTaskService.getUnassignedPickUpOrders({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      pageIndex,
      pageSize,
    });

    return response.ok(res, data);
  });

  // ============ Rider Management Endpoints ============
  getAvailableRidersController = catchErrors(async (req, res) => {
    const result = GetRidersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { deliveryArea, deliveryWindow, isActive } = result.data;

    const riders = await this.deliveryTaskService.getAvailableRiders({
      deliveryArea,
      deliveryWindow,
      isActive: isActive ?? true,
    });

    return response.ok(res, { riders });
  });

  getAvailableRidersForOptionsController = catchErrors(async (req, res) => {
    const result = GetRidersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { deliveryArea, deliveryWindow, isActive } = result.data;

    const riders = await this.deliveryTaskService.getAvailableRidersForOptions({
      deliveryArea,
      deliveryWindow,
      isActive: isActive ?? true,
    });

    return response.ok(res, riders);
  });

  createRiderProfileController = catchErrors(async (req, res) => {
    const result = CreateRiderProfileBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const profile = await this.deliveryTaskService.createRiderProfile(
      result.data,
    );

    return response.created(res, profile);
  });

  updateRiderProfileController = catchErrors(async (req, res) => {
    const { userId } = req.params as { userId: string };
    appAssert(userId, BAD_REQUEST, "User ID is required");

    const result = UpdateRiderProfileBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const profile = await this.deliveryTaskService.updateRiderProfile(
      userId,
      result.data,
    );

    return response.ok(res, profile);
  });

  getRiderTaskStatsController = catchErrors(async (req, res) => {
    const result = GetRiderTaskStatsQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { riderId, deliveryDate } = result.data;

    const data = await this.deliveryTaskService.getRiderTaskStats({
      riderId,
      deliveryDate,
    });

    return response.ok(res, data);
  });

  getRiderTasksController = catchErrors(async (req, res) => {
    const result = GetRiderTasksQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { riderId, deliveryDate, pageIndex, pageSize } = result.data;

    const data = await this.deliveryTaskService.getRiderTasks({
      riderId,
      deliveryDate,
      pageIndex,
      pageSize,
    });

    return response.ok(res, data);
  });

  getRiderCompletedTasksController = catchErrors(async (req, res) => {
    const result = GetRiderTasksQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { riderId, deliveryDate, pageIndex, pageSize } = result.data;

    const data = await this.deliveryTaskService.getRiderCompletedTasks({
      riderId,
      deliveryDate,
      pageIndex,
      pageSize,
    });

    return response.ok(res, data);
  });

  getRiderProfileByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, BAD_REQUEST, "User ID is required");

    const rider = await this.deliveryTaskService.getRiderProfileById(id);

    return response.ok(res, rider);
  });

  getRiderProfileByUserIdController = catchErrors(async (req, res) => {
    const { userId } = req.params as { userId: string };
    appAssert(userId, BAD_REQUEST, "User ID is required");

    const rider =
      await this.deliveryTaskService.getRiderProfileByUserId(userId);

    return response.ok(res, rider);
  });

  // ============ Route Optimizer Endpoints ============

  getTasksForRouteOptimizerController = catchErrors(async (req, res) => {
    const result = GetTasksForRouteOptimizerQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { deliveryDate, deliveryArea, deliveryWindow, assignedRiderId } =
      result.data;

    const data = await this.deliveryTaskService.getTasksForRouteOptimizer({
      deliveryDate,
      deliveryArea,
      deliveryWindow,
      assignedRiderId,
    });

    return response.ok(res, data);
  });

  updateTaskSequencesController = catchErrors(async (req, res) => {
    const result = UpdateTaskSequencesBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const updatedTasks = await this.deliveryTaskService.updateTaskSequences(
      result.data.sequences,
    );

    return response.ok(res, { tasks: updatedTasks });
  });

  createDeliveryTasksWithoutRiderController = catchErrors(async (req, res) => {
    const result = CreateDeliveryTasksFromGroupingBodySchema.safeParse(
      req.body,
    );
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const { deliveryDate, deliveryArea, deliveryWindow } = result.data;

    const data = await this.deliveryTaskService.createDeliveryTasksWithoutRider(
      {
        deliveryDate,
        deliveryArea,
        deliveryWindow,
      },
    );

    return response.created(res, data);
  });

  assignRiderWithSequencesController = catchErrors(async (req, res) => {
    const body = req.body;
    appAssert(body, BAD_REQUEST, "Invalid request body");

    const { taskIds, riderId, sequences } = body;
    appAssert(
      taskIds && Array.isArray(taskIds) && taskIds.length > 0,
      BAD_REQUEST,
      "taskIds is required and must be a non-empty array",
    );
    appAssert(riderId, BAD_REQUEST, "riderId is required");

    const updatedTasks =
      await this.deliveryTaskService.assignRiderWithSequences({
        taskIds,
        riderId,
        sequences,
      });

    return response.ok(res, { tasks: updatedTasks });
  });

  // ============ GPS Tracking Endpoints ============

  /**
   * Start rider shift - sets rider as online
   * POST /api/delivery-board/shift/start
   */
  startShiftController = catchErrors(async (req, res) => {
    const userId = req.userId!.toString();
    const riderProfile = await this.deliveryTaskService.startRiderShift(userId);

    return response.ok(res, riderProfile, "Shift started successfully");
  });

  /**
   * End rider shift - sets rider as offline
   * POST /api/delivery-board/shift/end
   */
  endShiftController = catchErrors(async (req, res) => {
    const userId = req.userId!.toString();
    const riderProfile = await this.deliveryTaskService.endRiderShift(userId);

    return response.ok(res, riderProfile, "Shift ended successfully");
  });

  /**
   * Update rider location
   * POST /api/delivery-board/location
   */
  updateLocationController = catchErrors(async (req, res) => {
    const userId = req.userId!.toString();
    const result = UpdateRiderLocationBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid location data");

    const { latitude, longitude, accuracy, speed, heading } = result.data;

    const riderProfile = await this.deliveryTaskService.updateRiderLocation({
      userId,
      latitude,
      longitude,
      accuracy,
      speed,
      heading,
    });

    return response.ok(res, riderProfile, "Location updated");
  });

  /**
   * Get rider's current shift status
   * GET /api/delivery-board/shift/status
   */
  getShiftStatusController = catchErrors(async (req, res) => {
    const userId = req.userId!.toString();
    const status = await this.deliveryTaskService.getRiderShiftStatus(userId);

    return response.ok(res, status);
  });

  /**
   * Get all online riders with locations (admin only)
   * GET /api/delivery-board/riders/online
   */
  getOnlineRidersController = catchErrors(async (req, res) => {
    const result = GetOnlineRidersQuerySchema.safeParse(req.query);
    const deliveryArea = result.success ? result.data.deliveryArea : undefined;

    const riders = await this.deliveryTaskService.getOnlineRiders(deliveryArea);

    return response.ok(res, riders);
  });
}
