"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const delivery_task_schema_1 = require("../delivery-task.schema");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
class DeliveryBoardController {
    constructor(deliveryTaskService) {
        this.deliveryTaskService = deliveryTaskService;
        // ============ Unassigned Orders Endpoints ============
        this.getGroupedUnassignedOrdersController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetUnassignedOrdersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { filter } = result.data;
            const { deliveryDate, deliveryArea, deliveryWindow } = filter;
            const groupedOrders = await this.deliveryTaskService.getGroupedUnassignedOrders({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
            });
            return response_utils_1.default.ok(res, groupedOrders);
        });
        this.getUnassignedOrdersListController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetUnassignedOrdersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { pageIndex, pageSize, filter } = result.data;
            const { deliveryDate, deliveryArea, deliveryWindow } = filter;
            const data = await this.deliveryTaskService.getUnassignedDeliveryOrders({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, data);
        });
        // ============ Delivery Tasks Endpoints ============
        this.getDeliveryTasksController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetDeliveryTasksQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { pageIndex, pageSize, filter } = result.data;
            const { deliveryDate, deliveryArea, deliveryWindow, taskStatus, assignedRiderId, } = filter;
            const data = await this.deliveryTaskService.getDeliveryTasks({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                taskStatus,
                assignedRiderId,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, data);
        });
        this.getDeliveryTaskByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_task_schema_1.TaskIdParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid task ID");
            const task = await this.deliveryTaskService.getDeliveryTaskById(paramsResult.data.taskId);
            return response_utils_1.default.ok(res, task);
        });
        this.createDeliveryTaskController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.CreateDeliveryTaskBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const task = await this.deliveryTaskService.createDeliveryTask({
                orderIds: result.data.orderIds,
            });
            return response_utils_1.default.created(res, task);
        });
        this.createDeliveryTasksFromGroupingController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.CreateDeliveryTasksFromGroupingBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const { deliveryDate, deliveryArea, deliveryWindow } = result.data;
            const data = await this.deliveryTaskService.createDeliveryTasksFromGrouping({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
            });
            return response_utils_1.default.created(res, data);
        });
        // ============ Rider Assignment Endpoints ============
        this.assignRiderController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_task_schema_1.TaskIdParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid task ID");
            const bodyResult = delivery_task_schema_1.AssignRiderBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(bodyResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            // Check if skipValidation is requested (admin override)
            const skipValidation = req.query.skipValidation === "true";
            const task = await this.deliveryTaskService.assignRiderToTask({
                taskId: paramsResult.data.taskId,
                riderId: bodyResult.data.riderId,
                skipValidation,
            });
            return response_utils_1.default.ok(res, task);
        });
        this.assignRiderToMultipleTaskController = (0, catchError_utils_1.default)(async (req, res) => {
            const body = req.body;
            (0, appAssert_utils_1.default)(body, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const { deliveryDate, deliveryArea, deliveryWindow, riderId } = body;
            const data = await this.deliveryTaskService.createDeliveryTasksFromGrouping({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                riderId,
            });
            return response_utils_1.default.created(res, data);
        });
        this.unassignRiderController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_task_schema_1.TaskIdParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid task ID");
            const task = await this.deliveryTaskService.unassignRiderFromTask(paramsResult.data.taskId);
            return response_utils_1.default.ok(res, task);
        });
        // ============ Status Update Endpoints ============
        this.updateTaskStatusController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_task_schema_1.TaskIdParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid task ID");
            const bodyResult = delivery_task_schema_1.UpdateTaskStatusBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(bodyResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const task = await this.deliveryTaskService.updateTaskStatus({
                taskId: paramsResult.data.taskId,
                status: bodyResult.data.status,
            });
            return response_utils_1.default.ok(res, task);
        });
        // ============ Pickup Order Endpoints ============
        this.markOrderPickedUpController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_task_schema_1.OrderIdParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid order ID");
            const order = await this.deliveryTaskService.markOrderAsPickedUp(paramsResult.data.orderId);
            return response_utils_1.default.ok(res, order);
        });
        this.markMultipleOrdersAsPickedUpController = (0, catchError_utils_1.default)(async (req, res) => {
            const { orderIds } = req.body;
            (0, appAssert_utils_1.default)(orderIds, httpStatusCode_1.BAD_REQUEST, "Invalid order ID's");
            const orders = await this.deliveryTaskService.markMultipleOrdersAsPickedUp(orderIds);
            return response_utils_1.default.ok(res, orders);
        });
        this.getUnassignedPickUpOrdersController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetPickUpOrdersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { pageIndex, pageSize, filter } = result.data;
            const { deliveryDate, deliveryArea, deliveryWindow } = filter;
            const data = await this.deliveryTaskService.getUnassignedPickUpOrders({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, data);
        });
        // ============ Rider Management Endpoints ============
        this.getAvailableRidersController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetRidersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { deliveryArea, deliveryWindow, isActive } = result.data;
            const riders = await this.deliveryTaskService.getAvailableRiders({
                deliveryArea,
                deliveryWindow,
                isActive: isActive ?? true,
            });
            return response_utils_1.default.ok(res, { riders });
        });
        this.getAvailableRidersForOptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetRidersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { deliveryArea, deliveryWindow, isActive } = result.data;
            const riders = await this.deliveryTaskService.getAvailableRidersForOptions({
                deliveryArea,
                deliveryWindow,
                isActive: isActive ?? true,
            });
            return response_utils_1.default.ok(res, riders);
        });
        this.createRiderProfileController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.CreateRiderProfileBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const profile = await this.deliveryTaskService.createRiderProfile(result.data);
            return response_utils_1.default.created(res, profile);
        });
        this.updateRiderProfileController = (0, catchError_utils_1.default)(async (req, res) => {
            const { userId } = req.params;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.BAD_REQUEST, "User ID is required");
            const result = delivery_task_schema_1.UpdateRiderProfileBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const profile = await this.deliveryTaskService.updateRiderProfile(userId, result.data);
            return response_utils_1.default.ok(res, profile);
        });
        this.getRiderTaskStatsController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetRiderTaskStatsQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { riderId, deliveryDate } = result.data;
            const data = await this.deliveryTaskService.getRiderTaskStats({
                riderId,
                deliveryDate,
            });
            return response_utils_1.default.ok(res, data);
        });
        this.getRiderTasksController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetRiderTasksQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { riderId, deliveryDate, pageIndex, pageSize } = result.data;
            const data = await this.deliveryTaskService.getRiderTasks({
                riderId,
                deliveryDate,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, data);
        });
        this.getRiderCompletedTasksController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetRiderTasksQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { riderId, deliveryDate, pageIndex, pageSize } = result.data;
            const data = await this.deliveryTaskService.getRiderCompletedTasks({
                riderId,
                deliveryDate,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, data);
        });
        this.getRiderProfileByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.BAD_REQUEST, "User ID is required");
            const rider = await this.deliveryTaskService.getRiderProfileById(id);
            return response_utils_1.default.ok(res, rider);
        });
        this.getRiderProfileByUserIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { userId } = req.params;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.BAD_REQUEST, "User ID is required");
            const rider = await this.deliveryTaskService.getRiderProfileByUserId(userId);
            return response_utils_1.default.ok(res, rider);
        });
        // ============ Route Optimizer Endpoints ============
        this.getTasksForRouteOptimizerController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetTasksForRouteOptimizerQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { deliveryDate, deliveryArea, deliveryWindow, assignedRiderId } = result.data;
            const data = await this.deliveryTaskService.getTasksForRouteOptimizer({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
                assignedRiderId,
            });
            return response_utils_1.default.ok(res, data);
        });
        this.updateTaskSequencesController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.UpdateTaskSequencesBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const updatedTasks = await this.deliveryTaskService.updateTaskSequences(result.data.sequences);
            return response_utils_1.default.ok(res, { tasks: updatedTasks });
        });
        this.createDeliveryTasksWithoutRiderController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.CreateDeliveryTasksFromGroupingBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const { deliveryDate, deliveryArea, deliveryWindow } = result.data;
            const data = await this.deliveryTaskService.createDeliveryTasksWithoutRider({
                deliveryDate,
                deliveryArea,
                deliveryWindow,
            });
            return response_utils_1.default.created(res, data);
        });
        this.assignRiderWithSequencesController = (0, catchError_utils_1.default)(async (req, res) => {
            const body = req.body;
            (0, appAssert_utils_1.default)(body, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const { taskIds, riderId, sequences } = body;
            (0, appAssert_utils_1.default)(taskIds && Array.isArray(taskIds) && taskIds.length > 0, httpStatusCode_1.BAD_REQUEST, "taskIds is required and must be a non-empty array");
            (0, appAssert_utils_1.default)(riderId, httpStatusCode_1.BAD_REQUEST, "riderId is required");
            const updatedTasks = await this.deliveryTaskService.assignRiderWithSequences({
                taskIds,
                riderId,
                sequences,
            });
            return response_utils_1.default.ok(res, { tasks: updatedTasks });
        });
        // ============ GPS Tracking Endpoints ============
        /**
         * Start rider shift - sets rider as online
         * POST /api/delivery-board/shift/start
         */
        this.startShiftController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId.toString();
            const riderProfile = await this.deliveryTaskService.startRiderShift(userId);
            return response_utils_1.default.ok(res, riderProfile, "Shift started successfully");
        });
        /**
         * End rider shift - sets rider as offline
         * POST /api/delivery-board/shift/end
         */
        this.endShiftController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId.toString();
            const riderProfile = await this.deliveryTaskService.endRiderShift(userId);
            return response_utils_1.default.ok(res, riderProfile, "Shift ended successfully");
        });
        /**
         * Update rider location
         * POST /api/delivery-board/location
         */
        this.updateLocationController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId.toString();
            const result = delivery_task_schema_1.UpdateRiderLocationBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid location data");
            const { latitude, longitude, accuracy, speed, heading } = result.data;
            const riderProfile = await this.deliveryTaskService.updateRiderLocation({
                userId,
                latitude,
                longitude,
                accuracy,
                speed,
                heading,
            });
            return response_utils_1.default.ok(res, riderProfile, "Location updated");
        });
        /**
         * Get rider's current shift status
         * GET /api/delivery-board/shift/status
         */
        this.getShiftStatusController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId.toString();
            const status = await this.deliveryTaskService.getRiderShiftStatus(userId);
            return response_utils_1.default.ok(res, status);
        });
        /**
         * Get all online riders with locations (admin only)
         * GET /api/delivery-board/riders/online
         */
        this.getOnlineRidersController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_task_schema_1.GetOnlineRidersQuerySchema.safeParse(req.query);
            const deliveryArea = result.success ? result.data.deliveryArea : undefined;
            const riders = await this.deliveryTaskService.getOnlineRiders(deliveryArea);
            return response_utils_1.default.ok(res, riders);
        });
    }
}
exports.default = DeliveryBoardController;
