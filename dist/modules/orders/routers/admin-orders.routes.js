"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_orders_controller_1 = __importDefault(require("../controllers/admin-orders.controller"));
const admin_orders_services_1 = __importDefault(require("../services/admin-orders.services"));
const cancellation_request_repository_1 = __importDefault(require("../repository/cancellation-request.repository"));
const subscription_repository_1 = __importDefault(require("../repository/subscription.repository"));
const order_repository_1 = __importDefault(require("../repository/order.repository"));
const delivery_task_repository_1 = __importDefault(require("../../../modules/delivery/repository/delivery-task.repository"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const order_schema_1 = require("../order.schema");
const common_schema_1 = require("../../../shared/schema/common.schema");
const user_repository_1 = __importDefault(require("../../../modules/user/repository/user.repository"));
const address_repository_1 = __importDefault(require("../../../modules/user/repository/address.repository"));
const adminOrdersRouter = (0, express_1.Router)();
// Initialize repositories
const cancellationRequestRepository = new cancellation_request_repository_1.default();
const subscriptionRepository = new subscription_repository_1.default();
const orderRepository = new order_repository_1.default();
const deliveryTaskRepository = new delivery_task_repository_1.default();
const userRepository = new user_repository_1.default();
const addressRepository = new address_repository_1.default();
// Initialize service
const adminOrderService = new admin_orders_services_1.default(cancellationRequestRepository, subscriptionRepository, orderRepository, deliveryTaskRepository, userRepository, addressRepository);
// Initialize controller
const adminOrderController = new admin_orders_controller_1.default(adminOrderService);
// ============ Cancellation Request Routes ============
// Create cancellation request (Customer endpoint)
adminOrdersRouter.post("/cancellation-requests", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Customer), (0, validate_request_middleware_1.validateRequest)({ body: order_schema_1.CreateCancellationRequestSchema }), adminOrderController.createCancellationRequestController);
// Get all cancellation requests (Admin endpoint)
adminOrdersRouter.get("/cancellation-requests", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), // kitchen dashboard loads this too
(0, validate_request_middleware_1.validateRequest)({ query: order_schema_1.GetCancellationRequestsQuerySchema }), adminOrderController.getCancellationRequestsController);
// Get cancellation request by ID
adminOrdersRouter.get("/cancellation-requests/:requestId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsRequestIdSchema,
}), adminOrderController.getCancellationRequestByIdController);
// Process cancellation request (Admin endpoint)
adminOrdersRouter.patch("/cancellation-requests/:requestId/process", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsRequestIdSchema,
    body: order_schema_1.ProcessCancellationRequestSchema,
}), adminOrderController.processCancellationRequestController);
// ============ Delivered Orders Routes ============
// Get all delivered orders (Admin endpoint)
adminOrdersRouter.get("/delivered-orders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({ query: order_schema_1.GetDeliveredOrdersQuerySchema }), adminOrderController.getDeliveredOrdersController);
// Get delivered order by ID
adminOrdersRouter.get("/delivered-orders/:taskId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsTaskIdSchema,
}), adminOrderController.getDeliveredOrderByIdController);
// ============ Bulk Order Status Routes ============
// Bulk update order status (Admin endpoint)
adminOrdersRouter.patch("/orders/bulk-status", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: order_schema_1.BulkUpdateOrderStatusSchema }), adminOrderController.bulkUpdateOrderStatusController);
adminOrdersRouter.patch("/orders/bulk-status/by-filter", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ body: order_schema_1.BulkUpdateOrderStatusByFilterSchema }), adminOrderController.bulkUpdateOrderStatusByFilterController);
// ============ On-Hold Orders Routes ============
// Get all on-hold orders (Admin endpoint)
adminOrdersRouter.get("/on-hold-orders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({ query: order_schema_1.GetOnHoldOrdersQuerySchema }), adminOrderController.getOnHoldOrdersController);
// Get on-hold order by task ID
adminOrdersRouter.get("/on-hold-orders/:taskId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({ params: common_schema_1.ParamsTaskIdSchema }), adminOrderController.getOnHoldOrderByIdController);
// Cancel on-hold task and associated subscription (Admin endpoint)
adminOrdersRouter.post("/on-hold-orders/:taskId/cancel", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsTaskIdSchema,
    body: order_schema_1.CancelOnHoldTaskSchema,
}), adminOrderController.cancelOnHoldTaskController);
// ============ Allergy Report Routes ============
// Download allergy exclusion report PDF (Admin endpoint)
adminOrdersRouter.get("/allergy-report/download", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({ query: order_schema_1.AllergyReportQuerySchema }), adminOrderController.downloadAllergyReportController);
exports.default = adminOrdersRouter;
