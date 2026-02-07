import { Router } from "express";
import DeliveryBoardController from "../controllers/delivery-board.controller";
import DeliveryTaskService from "../services/delivery-task.services";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import RiderProfileRepository from "../repository/rider-profile.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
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
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getGroupedUnassignedOrdersController,
);

deliveryBoardRouter.get(
  "/unassigned-orders/list",
  validateRequest({ query: GetUnassignedOrdersQuerySchema }),
  deliveryBoardController.getUnassignedOrdersListController,
);

// ============ Delivery Tasks Routes ============
deliveryBoardRouter.get(
  "/tasks",
  validateRequest({ query: GetDeliveryTasksQuerySchema }),
  deliveryBoardController.getDeliveryTasksController,
);

deliveryBoardRouter.get(
  "/tasks/:taskId",
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.getDeliveryTaskByIdController,
);

deliveryBoardRouter.post(
  "/tasks",
  validateRequest({ body: CreateDeliveryTaskBodySchema }),
  deliveryBoardController.createDeliveryTaskController,
);

deliveryBoardRouter.post(
  "/tasks/auto-create",
  validateRequest({ body: CreateDeliveryTasksFromGroupingBodySchema }),
  deliveryBoardController.createDeliveryTasksFromGroupingController,
);

deliveryBoardRouter.post(
  "/tasks/create-assign",
  validateRequest({ body: CreateAssignedMultipleTaskSchema }),
  deliveryBoardController.assignRiderToMultipleTaskController,
);

// ============ Rider Assignment Routes ============
deliveryBoardRouter.patch(
  "/tasks/:taskId/assign",
  validateRequest({
    params: TaskIdParamsSchema,
    body: AssignRiderBodySchema,
  }),
  deliveryBoardController.assignRiderController,
);

deliveryBoardRouter.patch(
  "/tasks/:taskId/unassign",
  validateRequest({ params: TaskIdParamsSchema }),
  deliveryBoardController.unassignRiderController,
);

// ============ Status Update Routes ============
deliveryBoardRouter.patch(
  "/tasks/:taskId/status",
  validateRequest({
    params: TaskIdParamsSchema,
    body: UpdateTaskStatusBodySchema,
  }),
  deliveryBoardController.updateTaskStatusController,
);

// ============ Pickup Order Routes ============
deliveryBoardRouter.patch(
  "/orders/:orderId/pickup",
  validateRequest({ params: OrderIdParamsSchema }),
  deliveryBoardController.markOrderPickedUpController,
);

deliveryBoardRouter.patch(
  "/orders/multiple-pickup",
  validateRequest({ body: OrderIdsParamsSchema }),
  deliveryBoardController.markMultipleOrdersAsPickedUpController,
);

deliveryBoardRouter.get(
  "/pickup/list",
  validateRequest({ query: GetPickUpOrdersQuerySchema }),
  deliveryBoardController.getUnassignedPickUpOrdersController,
);

// ============ Rider Management Routes ============

deliveryBoardRouter.get(
  "/riders",
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersController,
);

deliveryBoardRouter.get(
  "/riders/options",
  validateRequest({ query: GetRidersQuerySchema }),
  deliveryBoardController.getAvailableRidersForOptionsController,
);

// GPS Tracking: Get online riders (must be before /riders/:userId)
deliveryBoardRouter.get(
  "/riders/online",
  validateRequest({ query: GetOnlineRidersQuerySchema }),
  deliveryBoardController.getOnlineRidersController,
);

deliveryBoardRouter.post(
  "/riders",
  validateRequest({ body: CreateRiderProfileBodySchema }),
  deliveryBoardController.createRiderProfileController,
);

deliveryBoardRouter.patch(
  "/riders/:userId",
  validateRequest({
    params: ParamsUserIdSchema,
    body: UpdateRiderProfileBodySchema,
  }),
  deliveryBoardController.updateRiderProfileController,
);

deliveryBoardRouter.get(
  "/rider/tasks",
  validateRequest({ query: GetRiderTasksQuerySchema }),
  deliveryBoardController.getRiderTasksController,
);

deliveryBoardRouter.get(
  "/rider/tasks/completed",
  validateRequest({ query: GetRiderTasksQuerySchema }),
  deliveryBoardController.getRiderCompletedTasksController,
);

deliveryBoardRouter.get(
  "/rider/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  deliveryBoardController.getRiderProfileByIdController,
);

deliveryBoardRouter.get(
  "/riders/:userId",
  validateRequest({
    params: ParamsUserIdSchema,
  }),
  deliveryBoardController.getRiderProfileByUserIdController,
);

// ============ Route Optimizer Routes ============
deliveryBoardRouter.get(
  "/route-optimizer/tasks",
  validateRequest({ query: GetTasksForRouteOptimizerQuerySchema }),
  deliveryBoardController.getTasksForRouteOptimizerController,
);

deliveryBoardRouter.patch(
  "/route-optimizer/sequences",
  validateRequest({ body: UpdateTaskSequencesBodySchema }),
  deliveryBoardController.updateTaskSequencesController,
);

deliveryBoardRouter.post(
  "/route-optimizer/create-tasks",
  validateRequest({ body: CreateDeliveryTasksFromGroupingBodySchema }),
  deliveryBoardController.createDeliveryTasksWithoutRiderController,
);

deliveryBoardRouter.post(
  "/route-optimizer/assign-with-sequences",
  validateRequest({ body: AssignRiderWithSequencesBodySchema }),
  deliveryBoardController.assignRiderWithSequencesController,
);

// ============ GPS Tracking Routes ============
deliveryBoardRouter.post(
  "/shift/start",
  deliveryBoardController.startShiftController,
);

deliveryBoardRouter.post(
  "/shift/end",
  deliveryBoardController.endShiftController,
);

deliveryBoardRouter.get(
  "/shift/status",
  deliveryBoardController.getShiftStatusController,
);

deliveryBoardRouter.post(
  "/location",
  validateRequest({ body: UpdateRiderLocationBodySchema }),
  deliveryBoardController.updateLocationController,
);

export default deliveryBoardRouter;
