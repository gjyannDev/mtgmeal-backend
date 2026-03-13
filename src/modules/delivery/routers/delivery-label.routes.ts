import { Router } from "express";
import DeliveryLabelController from "../controllers/delivery-label.controller";
import DeliveryLabelService from "../services/delivery-label.services";
import DeliveryLabelRepository from "../repository/delivery-label.repository";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import {
  GenerateLabelsQuerySchema,
  TokenParamsSchema,
  UpdateStatusViaQrBodySchema,
} from "../delivery-label.schema";

const deliveryLabelRouter = Router();

// Initialize repositories
const deliveryLabelRepository = new DeliveryLabelRepository();
const deliveryTaskRepository = new DeliveryTaskRepository();
const orderRepository = new OrderRepository();

// Initialize service
const deliveryLabelService = new DeliveryLabelService(
  deliveryLabelRepository,
  deliveryTaskRepository,
  orderRepository,
);

// Initialize controller
const deliveryLabelController = new DeliveryLabelController(
  deliveryLabelService,
);

// ============ Admin Endpoints (Label Generation) ============
deliveryLabelRouter.post(
  "/generate",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({ query: GenerateLabelsQuerySchema }),
  deliveryLabelController.generateLabelsController,
);

deliveryLabelRouter.get(
  "/download",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Rider, UserRole.Kitchen),
  validateRequest({ query: GenerateLabelsQuerySchema }),
  deliveryLabelController.downloadLabelsPdfController,
);

// ============ Rider Endpoints (QR Code Scanning) ============
deliveryLabelRouter.get(
  "/scan/:token",
  authenticate,
  requireRole(UserRole.Rider),
  validateRequest({ params: TokenParamsSchema }),
  deliveryLabelController.getDeliveryByTokenController,
);

deliveryLabelRouter.patch(
  "/scan/:token/status",
  authenticate,
  requireRole(UserRole.Rider),
  validateRequest({
    params: TokenParamsSchema,
    body: UpdateStatusViaQrBodySchema,
  }),
  deliveryLabelController.updateStatusViaQrController,
);

export default deliveryLabelRouter;
