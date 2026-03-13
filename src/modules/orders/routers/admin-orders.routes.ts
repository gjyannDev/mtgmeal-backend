import { Router } from "express";
import AdminOrderController from "../controllers/admin-orders.controller";
import AdminOrderService from "../services/admin-orders.services";
import CancellationRequestRepository from "../repository/cancellation-request.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import OrderRepository from "../repository/order.repository";
import DeliveryTaskRepository from "@/modules/delivery/repository/delivery-task.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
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
  validateRequest({ body: CreateCancellationRequestSchema }),
  adminOrderController.createCancellationRequestController,
);

// Get all cancellation requests (Admin endpoint)
adminOrdersRouter.get(
  "/cancellation-requests",
  validateRequest({ query: GetCancellationRequestsQuerySchema }),
  adminOrderController.getCancellationRequestsController,
);

// Get cancellation request by ID
adminOrdersRouter.get(
  "/cancellation-requests/:requestId",
  validateRequest({
    params: ParamsRequestIdSchema,
  }),
  adminOrderController.getCancellationRequestByIdController,
);

// Process cancellation request (Admin endpoint)
adminOrdersRouter.patch(
  "/cancellation-requests/:requestId/process",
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
  validateRequest({ query: GetDeliveredOrdersQuerySchema }),
  adminOrderController.getDeliveredOrdersController,
);

// Get delivered order by ID
adminOrdersRouter.get(
  "/delivered-orders/:taskId",
  validateRequest({
    params: ParamsTaskIdSchema,
  }),
  adminOrderController.getDeliveredOrderByIdController,
);

// ============ Bulk Order Status Routes ============

// Bulk update order status (Admin endpoint)
adminOrdersRouter.patch(
  "/orders/bulk-status",
  validateRequest({ body: BulkUpdateOrderStatusSchema }),
  adminOrderController.bulkUpdateOrderStatusController,
);

adminOrdersRouter.patch(
  "/orders/bulk-status/by-filter",
  validateRequest({ body: BulkUpdateOrderStatusByFilterSchema }),
  adminOrderController.bulkUpdateOrderStatusByFilterController,
);

// ============ On-Hold Orders Routes ============

// Get all on-hold orders (Admin endpoint)
adminOrdersRouter.get(
  "/on-hold-orders",
  validateRequest({ query: GetOnHoldOrdersQuerySchema }),
  adminOrderController.getOnHoldOrdersController,
);

// Get on-hold order by task ID
adminOrdersRouter.get(
  "/on-hold-orders/:taskId",
  validateRequest({ params: ParamsTaskIdSchema }),
  adminOrderController.getOnHoldOrderByIdController,
);

// Cancel on-hold task and associated subscription (Admin endpoint)
adminOrdersRouter.post(
  "/on-hold-orders/:taskId/cancel",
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
  validateRequest({ query: AllergyReportQuerySchema }),
  adminOrderController.downloadAllergyReportController,
);

export default adminOrdersRouter;
