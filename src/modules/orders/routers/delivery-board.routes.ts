import { Router } from "express";
import DeliveryBoardController from "../controllers/delivery-board.controller";
import DeliveryTaskService from "../services/delivery-task.services";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import RiderProfileRepository from "../repository/rider-profile.repository";
import OrderRepository from "../repository/order.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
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
import {
  ParamsIdSchema,
  ParamsUserIdSchema,
} from "@/shared/schema/common.schema";

const deliveryBoardRouter = Router();

// Initialize repositories
const deliveryTaskRepository = new DeliveryTaskRepository();
const riderProfileRepository = new RiderProfileRepository();
const orderRepository = new OrderRepository();

// Initialize service
const deliveryTaskService = new DeliveryTaskService(
  deliveryTaskRepository,
  riderProfileRepository,
  orderRepository
);

// Initialize controller
const deliveryBoardController = new DeliveryBoardController(
  deliveryTaskService
);

// ============ Unassigned Orders Routes ============

/**
 * !GET /delivery-board/unassigned-orders
 * Get grouped unassigned delivery orders ready for task creation
 */
deliveryBoardRouter.get(
  "/unassigned-orders",
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getGroupedUnassignedOrdersController
);

/**
 * !GET /delivery-board/unassigned-orders/list
 * Get individual unassigned delivery orders (paginated)
 */
deliveryBoardRouter.get(
  "/unassigned-orders/list",
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getUnassignedOrdersListController
);

// ============ Delivery Tasks Routes ============

/**
 * GET /delivery-board/tasks
 * Get delivery tasks with filters
 */
deliveryBoardRouter.get(
  "/tasks",
  validateRequest({ query: GetDeliveryTasksQuerySchema }),
  deliveryBoardController.getDeliveryTasksController
);

/**
 * GET /delivery-board/tasks/:taskId
 * Get single delivery task by ID
 */
deliveryBoardRouter.get(
  "/tasks/:taskId",
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.getDeliveryTaskByIdController
);

/**
 * POST /delivery-board/tasks
 * Create a single delivery task from specific order IDs
 */
deliveryBoardRouter.post(
  "/tasks",
  validateRequest({ body: CreateDeliveryTaskBodySchema }),
  deliveryBoardController.createDeliveryTaskController
);

/**
 * POST /delivery-board/tasks/auto-create
 * Auto-create delivery tasks from all grouped eligible orders
 */
deliveryBoardRouter.post(
  "/tasks/auto-create",
  validateRequest({ body: CreateDeliveryTasksFromGroupingBodySchema }),
  deliveryBoardController.createDeliveryTasksFromGroupingController
);

// ============ Rider Assignment Routes ============

/**
 * PATCH /delivery-board/tasks/:taskId/assign
 * Assign a rider to a delivery task
 */
deliveryBoardRouter.patch(
  "/tasks/:taskId/assign",
  validateRequest({
    params: TaskIdParamsSchema,
    body: AssignRiderBodySchema,
  }),
  deliveryBoardController.assignRiderController
);

/**
 * PATCH /delivery-board/tasks/:taskId/unassign
 * Unassign rider from a delivery task
 */
deliveryBoardRouter.patch(
  "/tasks/:taskId/unassign",
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.unassignRiderController
);

// ============ Status Update Routes ============

/**
 * PATCH /delivery-board/tasks/:taskId/status
 * Update delivery task status
 */
deliveryBoardRouter.patch(
  "/tasks/:taskId/status",
  validateRequest({
    params: TaskIdParamsSchema,
    body: UpdateTaskStatusBodySchema,
  }),
  deliveryBoardController.updateTaskStatusController
);

// ============ Pickup Order Routes ============

/**
 * PATCH /delivery-board/orders/:orderId/pickup
 * Mark a pickup order as picked up
 */
deliveryBoardRouter.patch(
  "/orders/:orderId/pickup",
  validateRequest({ params: OrderIdParamsSchema }),
  deliveryBoardController.markOrderPickedUpController
);

// ============ Rider Management Routes ============

deliveryBoardRouter.get(
  "/riders",
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersController
);

deliveryBoardRouter.get(
  "/riders/options",
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersForOptionsController
);

deliveryBoardRouter.post(
  "/riders",
  validateRequest({ body: CreateRiderProfileBodySchema }),
  deliveryBoardController.createRiderProfileController
);

deliveryBoardRouter.patch(
  "/riders/:userId",
  validateRequest({
    params: ParamsUserIdSchema,
    body: UpdateRiderProfileBodySchema,
  }),
  deliveryBoardController.updateRiderProfileController
);

deliveryBoardRouter.get(
  "/rider/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  deliveryBoardController.getRiderProfileByIdController
);

export default deliveryBoardRouter;
