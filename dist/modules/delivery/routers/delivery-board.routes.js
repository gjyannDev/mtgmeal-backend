"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const delivery_board_controller_1 = __importDefault(require("../controllers/delivery-board.controller"));
const delivery_task_services_1 = __importDefault(require("../services/delivery-task.services"));
const delivery_task_repository_1 = __importDefault(require("../repository/delivery-task.repository"));
const rider_profile_repository_1 = __importDefault(require("../repository/rider-profile.repository"));
const order_repository_1 = __importDefault(require("../../../modules/orders/repository/order.repository"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const delivery_task_schema_1 = require("../delivery-task.schema");
const common_schema_1 = require("../../../shared/schema/common.schema");
const address_repository_1 = __importDefault(require("../../../modules/user/repository/address.repository"));
const deliveryBoardRouter = (0, express_1.Router)();
// Initialize repositories
const deliveryTaskRepository = new delivery_task_repository_1.default();
const riderProfileRepository = new rider_profile_repository_1.default();
const orderRepository = new order_repository_1.default();
const addressRepository = new address_repository_1.default();
// Initialize service
const deliveryTaskService = new delivery_task_services_1.default(deliveryTaskRepository, riderProfileRepository, orderRepository, addressRepository);
// Initialize controller
const deliveryBoardController = new delivery_board_controller_1.default(deliveryTaskService);
// ============ Unassigned Orders Routes ============
deliveryBoardRouter.get("/unassigned-orders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetUnassignedOrdersQuerySchema }), deliveryBoardController.getGroupedUnassignedOrdersController);
deliveryBoardRouter.get("/unassigned-orders/list", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetUnassignedOrdersQuerySchema }), deliveryBoardController.getUnassignedOrdersListController);
// ============ Delivery Tasks Routes ============
deliveryBoardRouter.get("/tasks", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetDeliveryTasksQuerySchema }), deliveryBoardController.getDeliveryTasksController);
deliveryBoardRouter.get("/tasks/:taskId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ params: delivery_task_schema_1.TaskIdParamsSchema }), deliveryBoardController.getDeliveryTaskByIdController);
deliveryBoardRouter.post("/tasks", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.CreateDeliveryTaskBodySchema }), deliveryBoardController.createDeliveryTaskController);
deliveryBoardRouter.post("/tasks/auto-create", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.CreateDeliveryTasksFromGroupingBodySchema }), deliveryBoardController.createDeliveryTasksFromGroupingController);
deliveryBoardRouter.post("/tasks/create-assign", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.CreateAssignedMultipleTaskSchema }), deliveryBoardController.assignRiderToMultipleTaskController);
// ============ Rider Assignment Routes ============
deliveryBoardRouter.patch("/tasks/:taskId/assign", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: delivery_task_schema_1.TaskIdParamsSchema,
    body: delivery_task_schema_1.AssignRiderBodySchema,
}), deliveryBoardController.assignRiderController);
deliveryBoardRouter.patch("/tasks/:taskId/unassign", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ params: delivery_task_schema_1.TaskIdParamsSchema }), deliveryBoardController.unassignRiderController);
// ============ Status Update Routes ============
deliveryBoardRouter.patch("/tasks/:taskId/status", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: delivery_task_schema_1.TaskIdParamsSchema,
    body: delivery_task_schema_1.UpdateTaskStatusBodySchema,
}), deliveryBoardController.updateTaskStatusController);
// ============ Pickup Order Routes ============
deliveryBoardRouter.patch("/orders/:orderId/pickup", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ params: delivery_task_schema_1.OrderIdParamsSchema }), deliveryBoardController.markOrderPickedUpController);
deliveryBoardRouter.patch("/orders/multiple-pickup", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.OrderIdsParamsSchema }), deliveryBoardController.markMultipleOrdersAsPickedUpController);
deliveryBoardRouter.get("/pickup/list", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetPickUpOrdersQuerySchema }), deliveryBoardController.getUnassignedPickUpOrdersController);
// ============ Rider Management Routes ============
deliveryBoardRouter.get("/riders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetRidersQuerySchema }), deliveryBoardController.getAvailableRidersController);
deliveryBoardRouter.get("/riders/options", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetRidersQuerySchema }), deliveryBoardController.getAvailableRidersForOptionsController);
// GPS Tracking: Get online riders (must be before /riders/:userId)
deliveryBoardRouter.get("/riders/online", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetOnlineRidersQuerySchema }), deliveryBoardController.getOnlineRidersController);
deliveryBoardRouter.post("/riders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.CreateRiderProfileBodySchema }), deliveryBoardController.createRiderProfileController);
deliveryBoardRouter.patch("/riders/:userId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsUserIdSchema,
    body: delivery_task_schema_1.UpdateRiderProfileBodySchema,
}), deliveryBoardController.updateRiderProfileController);
deliveryBoardRouter.get("/rider/task-stats", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), deliveryBoardController.getRiderTaskStatsController);
deliveryBoardRouter.get("/rider/tasks", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetRiderTasksQuerySchema }), deliveryBoardController.getRiderTasksController);
deliveryBoardRouter.get("/rider/tasks/completed", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetRiderTasksQuerySchema }), deliveryBoardController.getRiderCompletedTasksController);
deliveryBoardRouter.get("/rider/:id", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), deliveryBoardController.getRiderProfileByIdController);
deliveryBoardRouter.get("/riders/:userId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsUserIdSchema,
}), deliveryBoardController.getRiderProfileByUserIdController);
// ============ Route Optimizer Routes ============
deliveryBoardRouter.get("/route-optimizer/tasks", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ query: delivery_task_schema_1.GetTasksForRouteOptimizerQuerySchema }), deliveryBoardController.getTasksForRouteOptimizerController);
deliveryBoardRouter.patch("/route-optimizer/sequences", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.UpdateTaskSequencesBodySchema }), deliveryBoardController.updateTaskSequencesController);
deliveryBoardRouter.post("/route-optimizer/create-tasks", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.CreateDeliveryTasksFromGroupingBodySchema }), deliveryBoardController.createDeliveryTasksWithoutRiderController);
deliveryBoardRouter.post("/route-optimizer/assign-with-sequences", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.AssignRiderWithSequencesBodySchema }), deliveryBoardController.assignRiderWithSequencesController);
// ============ GPS Tracking Routes ============
deliveryBoardRouter.post("/shift/start", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), deliveryBoardController.startShiftController);
deliveryBoardRouter.post("/shift/end", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), deliveryBoardController.endShiftController);
deliveryBoardRouter.get("/shift/status", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), deliveryBoardController.getShiftStatusController);
deliveryBoardRouter.post("/location", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Rider), (0, validate_request_middleware_1.validateRequest)({ body: delivery_task_schema_1.UpdateRiderLocationBodySchema }), deliveryBoardController.updateLocationController);
exports.default = deliveryBoardRouter;
