import { Router } from "express";
import DeliveryBoardController from "../controllers/delivery-board.controller";
import DeliveryTaskService from "../services/delivery-task.services";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import RiderProfileRepository from "../repository/rider-profile.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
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
  CreateAssignedMultipleTaskSchema,
  GetPickUpOrdersQuerySchema,
  OrderIdsParamsSchema,
  GetRiderTasksQuerySchema,
  UpdateTaskSequencesBodySchema,
  GetTasksForRouteOptimizerQuerySchema,
  AssignRiderWithSequencesBodySchema,
  UpdateRiderLocationBodySchema,
  GetOnlineRidersQuerySchema,
} from "../delivery-task.schema";
import {
  ParamsIdSchema,
  ParamsUserIdSchema,
} from "@/shared/schema/common.schema";
import AddressRepository from "@/modules/user/repository/address.repository";

const deliveryBoardRouter = Router();

// Initialize repositories
const deliveryTaskRepository = new DeliveryTaskRepository();
const riderProfileRepository = new RiderProfileRepository();
const orderRepository = new OrderRepository();
const addressRepository = new AddressRepository();

// Initialize service
const deliveryTaskService = new DeliveryTaskService(
  deliveryTaskRepository,
  riderProfileRepository,
  orderRepository,
  addressRepository,
);

// Initialize controller
const deliveryBoardController = new DeliveryBoardController(
  deliveryTaskService,
);

// ============ Unassigned Orders Routes ============
deliveryBoardRouter.get(
  "/unassigned-orders",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getGroupedUnassignedOrdersController,
);

deliveryBoardRouter.get(
  "/unassigned-orders/list",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getUnassignedOrdersListController,
);

// ============ Delivery Tasks Routes ============
deliveryBoardRouter.get(
  "/tasks",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetDeliveryTasksQuerySchema }),
  deliveryBoardController.getDeliveryTasksController,
);

deliveryBoardRouter.get(
  "/tasks/:taskId",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.getDeliveryTaskByIdController,
);

deliveryBoardRouter.post(
  "/tasks",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: CreateDeliveryTaskBodySchema }),
  deliveryBoardController.createDeliveryTaskController,
);

deliveryBoardRouter.post(
  "/tasks/auto-create",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: CreateDeliveryTasksFromGroupingBodySchema }),
  deliveryBoardController.createDeliveryTasksFromGroupingController,
);

deliveryBoardRouter.post(
  "/tasks/create-assign",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: CreateAssignedMultipleTaskSchema }),
  deliveryBoardController.assignRiderToMultipleTaskController,
);

// ============ Rider Assignment Routes ============
deliveryBoardRouter.patch(
  "/tasks/:taskId/assign",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: TaskIdParamsSchema,
    body: AssignRiderBodySchema,
  }),
  deliveryBoardController.assignRiderController,
);

deliveryBoardRouter.patch(
  "/tasks/:taskId/unassign",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.unassignRiderController,
);

// ============ Status Update Routes ============
deliveryBoardRouter.patch(
  "/tasks/:taskId/status",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({
    params: TaskIdParamsSchema,
    body: UpdateTaskStatusBodySchema,
  }),
  deliveryBoardController.updateTaskStatusController,
);

// ============ Pickup Order Routes ============
deliveryBoardRouter.patch(
  "/orders/:orderId/pickup",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({ params: OrderIdParamsSchema }),
  deliveryBoardController.markOrderPickedUpController,
);

deliveryBoardRouter.patch(
  "/orders/multiple-pickup",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({ body: OrderIdsParamsSchema }),
  deliveryBoardController.markMultipleOrdersAsPickedUpController,
);

deliveryBoardRouter.get(
  "/pickup/list",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({ query: GetPickUpOrdersQuerySchema }),
  deliveryBoardController.getUnassignedPickUpOrdersController,
);

// ============ Rider Management Routes ============

deliveryBoardRouter.get(
  "/riders",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersController,
);

deliveryBoardRouter.get(
  "/riders/options",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersForOptionsController,
);

// GPS Tracking: Get online riders (must be before /riders/:userId)
deliveryBoardRouter.get(
  "/riders/online",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GetOnlineRidersQuerySchema }),
  deliveryBoardController.getOnlineRidersController,
);

deliveryBoardRouter.post(
  "/riders",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: CreateRiderProfileBodySchema }),
  deliveryBoardController.createRiderProfileController,
);

deliveryBoardRouter.patch(
  "/riders/:userId",
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Rider),
  validateRequest({
    params: ParamsUserIdSchema,
    body: UpdateRiderProfileBodySchema,
  }),
  deliveryBoardController.updateRiderProfileController,
);

deliveryBoardRouter.get(
  "/rider/task-stats",
  requireRole(UserRole.Rider),
  deliveryBoardController.getRiderTaskStatsController,
);

deliveryBoardRouter.get(
  "/rider/tasks",
  requireRole(UserRole.Rider),
  validateRequest({ query: GetRiderTasksQuerySchema }),
  deliveryBoardController.getRiderTasksController,
);

deliveryBoardRouter.get(
  "/rider/tasks/completed",
  requireRole(UserRole.Rider),
  validateRequest({ query: GetRiderTasksQuerySchema }),
  deliveryBoardController.getRiderCompletedTasksController,
);

deliveryBoardRouter.get(
  "/rider/:id",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  deliveryBoardController.getRiderProfileByIdController,
);

deliveryBoardRouter.get(
  "/riders/:userId",
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({
    params: ParamsUserIdSchema,
  }),
  deliveryBoardController.getRiderProfileByUserIdController,
);

// ============ Route Optimizer Routes ============
deliveryBoardRouter.get(
  "/route-optimizer/tasks",
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Rider),
  validateRequest({ query: GetTasksForRouteOptimizerQuerySchema }),
  deliveryBoardController.getTasksForRouteOptimizerController,
);

deliveryBoardRouter.patch(
  "/route-optimizer/sequences",
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Rider),
  validateRequest({ body: UpdateTaskSequencesBodySchema }),
  deliveryBoardController.updateTaskSequencesController,
);

deliveryBoardRouter.post(
  "/route-optimizer/create-tasks",
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Rider),
  validateRequest({ body: CreateDeliveryTasksFromGroupingBodySchema }),
  deliveryBoardController.createDeliveryTasksWithoutRiderController,
);

deliveryBoardRouter.post(
  "/route-optimizer/assign-with-sequences",
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Rider),
  validateRequest({ body: AssignRiderWithSequencesBodySchema }),
  deliveryBoardController.assignRiderWithSequencesController,
);

// ============ GPS Tracking Routes ============
deliveryBoardRouter.post(
  "/shift/start",
  requireRole(UserRole.Rider),
  deliveryBoardController.startShiftController,
);

deliveryBoardRouter.post(
  "/shift/end",
  requireRole(UserRole.Rider),
  deliveryBoardController.endShiftController,
);

deliveryBoardRouter.get(
  "/shift/status",
  requireRole(UserRole.Rider),
  deliveryBoardController.getShiftStatusController,
);

deliveryBoardRouter.post(
  "/location",
  requireRole(UserRole.Rider),
  validateRequest({ body: UpdateRiderLocationBodySchema }),
  deliveryBoardController.updateLocationController,
);

export default deliveryBoardRouter;
