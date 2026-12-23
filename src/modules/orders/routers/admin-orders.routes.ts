import { Router } from "express";
import AdminOrderController from "../controllers/admin-orders.controller";
import AdminOrderService from "../services/admin-orders.services";
import CancellationRequestRepository from "../repository/cancellation-request.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import OrderRepository from "../repository/order.repository";
import DeliveryTaskRepository from "@/modules/delivery/repository/delivery-task.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import {
  CreateCancellationRequestSchema,
  ProcessCancellationRequestSchema,
  GetCancellationRequestsQuerySchema,
  GetDeliveredOrdersQuerySchema,
  BulkUpdateOrderStatusSchema,
  BulkUpdateOrderStatusByFilterSchema,
  AllergyReportQuerySchema,
  GetOnHoldOrdersQuerySchema,
  CancelOnHoldTaskSchema,
} from "../order.schema";
import {
  ParamsRequestIdSchema,
  ParamsTaskIdSchema,
} from "@/shared/schema/common.schema";
import UserRepository from "@/modules/user/repository/user.repository";
import AddressRepository from "@/modules/user/repository/address.repository";

const adminOrdersRouter = Router();

// Initialize repositories
const cancellationRequestRepository = new CancellationRequestRepository();
const subscriptionRepository = new SubscriptionRepository();
const orderRepository = new OrderRepository();
const deliveryTaskRepository = new DeliveryTaskRepository();
const userRepository = new UserRepository();
const addressRepository = new AddressRepository();

// Initialize service
const adminOrderService = new AdminOrderService(
  cancellationRequestRepository,
  subscriptionRepository,
  orderRepository,
  deliveryTaskRepository,
  userRepository,
  addressRepository,
);

// Initialize controller
const adminOrderController = new AdminOrderController(adminOrderService);

// ============ Cancellation Request Routes ============

// Create cancellation request (Customer endpoint)
adminOrdersRouter.post(
  "/cancellation-requests",
  requireRole(UserRole.Customer),
  validateRequest({ body: CreateCancellationRequestSchema }),
  adminOrderController.createCancellationRequestController,
);

// Get all cancellation requests (Admin endpoint)
adminOrdersRouter.get(
  "/cancellation-requests",
  requireRole(UserRole.Admin, UserRole.Kitchen), // kitchen dashboard loads this too
  validateRequest({ query: GetCancellationRequestsQuerySchema }),
  adminOrderController.getCancellationRequestsController,
);

// Get cancellation request by ID
adminOrdersRouter.get(
  "/cancellation-requests/:requestId",
  requireRole(UserRole.Admin),
  validateRequest({
    params: ParamsRequestIdSchema,
  }),
  adminOrderController.getCancellationRequestByIdController,
);

// Process cancellation request (Admin endpoint)
adminOrdersRouter.patch(
  "/cancellation-requests/:requestId/process",
  requireRole(UserRole.Admin),
  validateRequest({
    params: ParamsRequestIdSchema,
    body: ProcessCancellationRequestSchema,
  }),
  adminOrderController.processCancellationRequestController,
);

// ============ Delivered Orders Routes ============

// Get all delivered orders (Admin endpoint)
adminOrdersRouter.get(
  "/delivered-orders",
  requireRole(UserRole.Admin),
  validateRequest({ query: GetDeliveredOrdersQuerySchema }),
  adminOrderController.getDeliveredOrdersController,
);

// Get delivered order by ID
adminOrdersRouter.get(
  "/delivered-orders/:taskId",
  requireRole(UserRole.Admin),
  validateRequest({
    params: ParamsTaskIdSchema,
  }),
  adminOrderController.getDeliveredOrderByIdController,
);

// ============ Bulk Order Status Routes ============

// Bulk update order status (Admin endpoint)
adminOrdersRouter.patch(
  "/orders/bulk-status",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: BulkUpdateOrderStatusSchema }),
  adminOrderController.bulkUpdateOrderStatusController,
);

adminOrdersRouter.patch(
  "/orders/bulk-status/by-filter",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ body: BulkUpdateOrderStatusByFilterSchema }),
  adminOrderController.bulkUpdateOrderStatusByFilterController,
);

// ============ On-Hold Orders Routes ============

// Get all on-hold orders (Admin endpoint)
adminOrdersRouter.get(
  "/on-hold-orders",
  requireRole(UserRole.Admin),
  validateRequest({ query: GetOnHoldOrdersQuerySchema }),
  adminOrderController.getOnHoldOrdersController,
);

// Get on-hold order by task ID
adminOrdersRouter.get(
  "/on-hold-orders/:taskId",
  requireRole(UserRole.Admin),
  validateRequest({ params: ParamsTaskIdSchema }),
  adminOrderController.getOnHoldOrderByIdController,
);

// Cancel on-hold task and associated subscription (Admin endpoint)
adminOrdersRouter.post(
  "/on-hold-orders/:taskId/cancel",
  requireRole(UserRole.Admin),
  validateRequest({
    params: ParamsTaskIdSchema,
    body: CancelOnHoldTaskSchema,
  }),
  adminOrderController.cancelOnHoldTaskController,
);

// ============ Allergy Report Routes ============

// Download allergy exclusion report PDF (Admin endpoint)
adminOrdersRouter.get(
  "/allergy-report/download",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: AllergyReportQuerySchema }),
  adminOrderController.downloadAllergyReportController,
);

export default adminOrdersRouter;
