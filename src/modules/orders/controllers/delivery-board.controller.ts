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
} from "../delivery-task.schema";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST } from "@/constants/httpStatusCode";

export default class DeliveryBoardController {
  constructor(private readonly deliveryTaskService: DeliveryTaskService) {}

  // ============ Unassigned Orders Endpoints ============

  /**
   * !GET /delivery-board/unassigned-orders
   * Get grouped unassigned delivery orders ready for task creation
   */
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

  /**
   * !GET /delivery-board/unassigned-orders/list
   * Get individual unassigned delivery orders (paginated)
   */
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

  /**
   * GET /delivery-board/tasks
   * Get delivery tasks with filters
   */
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

  /**
   * GET /delivery-board/tasks/:taskId
   * Get single delivery task by ID
   */
  getDeliveryTaskByIdController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const task = await this.deliveryTaskService.getDeliveryTaskById(
      paramsResult.data.taskId
    );

    return response.ok(res, task);
  });

  /**
   * POST /delivery-board/tasks
   * Create a single delivery task from specific order IDs
   */
  createDeliveryTaskController = catchErrors(async (req, res) => {
    const result = CreateDeliveryTaskBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const task = await this.deliveryTaskService.createDeliveryTask({
      orderIds: result.data.orderIds,
    });

    return response.created(res, task);
  });

  /**
   * POST /delivery-board/tasks/auto-create
   * Auto-create delivery tasks from all grouped eligible orders
   */
  createDeliveryTasksFromGroupingController = catchErrors(async (req, res) => {
    const result = CreateDeliveryTasksFromGroupingBodySchema.safeParse(
      req.body
    );
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const { deliveryDate, deliveryArea, deliveryWindow } = result.data;

    const data = await this.deliveryTaskService.createDeliveryTasksFromGrouping(
      {
        deliveryDate,
        deliveryArea,
        deliveryWindow,
      }
    );

    return response.created(res, data);
  });

  // ============ Rider Assignment Endpoints ============

  /**
   * PATCH /delivery-board/tasks/:taskId/assign
   * Assign a rider to a delivery task
   */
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

  /**
   * PATCH /delivery-board/tasks/:taskId/unassign
   * Unassign rider from a delivery task
   */
  unassignRiderController = catchErrors(async (req, res) => {
    const paramsResult = TaskIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid task ID");

    const task = await this.deliveryTaskService.unassignRiderFromTask(
      paramsResult.data.taskId
    );

    return response.ok(res, task);
  });

  // ============ Status Update Endpoints ============

  /**
   * PATCH /delivery-board/tasks/:taskId/status
   * Update delivery task status
   */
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

  /**
   * PATCH /delivery-board/orders/:orderId/pickup
   * Mark a pickup order as picked up
   */
  markOrderPickedUpController = catchErrors(async (req, res) => {
    const paramsResult = OrderIdParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid order ID");

    const order = await this.deliveryTaskService.markOrderAsPickedUp(
      paramsResult.data.orderId
    );

    return response.ok(res, order);
  });

  // ============ Rider Management Endpoints ============

  /**
   * GET /delivery-board/riders
   * Get available riders for assignment
   */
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

  /**
   * POST /delivery-board/riders
   * Create a new rider profile
   */
  createRiderProfileController = catchErrors(async (req, res) => {
    const result = CreateRiderProfileBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const profile = await this.deliveryTaskService.createRiderProfile(
      result.data
    );

    return response.created(res, profile);
  });

  /**
   * PATCH /delivery-board/riders/:userId
   * Update rider profile
   */
  updateRiderProfileController = catchErrors(async (req, res) => {
    const { userId } = req.params;
    appAssert(userId, BAD_REQUEST, "User ID is required");

    const result = UpdateRiderProfileBodySchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request body");

    const profile = await this.deliveryTaskService.updateRiderProfile(
      userId,
      result.data
    );

    return response.ok(res, profile);
  });
}
