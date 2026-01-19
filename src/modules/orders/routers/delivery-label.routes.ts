import { Router } from "express";
import DeliveryLabelController from "../controllers/delivery-label.controller";
import DeliveryLabelService from "../services/delivery-label.services";
import DeliveryLabelRepository from "../repository/delivery-label.repository";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
import {
  GenerateLabelsQuerySchema,
  TokenParamsSchema,
  UpdateStatusViaQrBodySchema,
} from "../delivery-label.schema";

const deliveryLabelRouter = Router();

// Initialize repositories
const deliveryLabelRepository = new DeliveryLabelRepository();
const deliveryTaskRepository = new DeliveryTaskRepository();

// Initialize service
const deliveryLabelService = new DeliveryLabelService(
  deliveryLabelRepository,
  deliveryTaskRepository,
);

// Initialize controller
const deliveryLabelController = new DeliveryLabelController(
  deliveryLabelService,
);

// ============ Admin Endpoints (Label Generation) ============

/**
 * !POST /delivery-labels/generate
 * Generate labels with QR codes for delivery tasks.
 * Returns JSON with label data including base64 QR code images.
 * Filters: deliveryDate (required), deliveryWindow (optional), deliveryArea (optional)
 */
deliveryLabelRouter.post(
  "/generate",
  validateRequest({ query: GenerateLabelsQuerySchema }),
  deliveryLabelController.generateLabelsController,
);

/**
 * !GET /delivery-labels/download
 * Download PDF containing delivery labels.
 * PDF format: 3 labels per page (4" x 6" each) on letter-size paper.
 * Filters: deliveryDate (required), deliveryWindow (optional), deliveryArea (optional)
 */
deliveryLabelRouter.get(
  "/download",
  validateRequest({ query: GenerateLabelsQuerySchema }),
  deliveryLabelController.downloadLabelsPdfController,
);

// ============ Rider Endpoints (QR Code Scanning) ============

/**
 * !GET /delivery-labels/scan/:token
 * Get delivery details by QR code token.
 * Token is validated for date and status.
 * Returns isReadOnly: true if delivery already completed.
 */
deliveryLabelRouter.get(
  "/scan/:token",
  validateRequest({ params: TokenParamsSchema }),
  deliveryLabelController.getDeliveryByTokenController,
);

/**
 * !PATCH /delivery-labels/scan/:token/status
 * Update delivery status via QR code.
 * One-time write: status to "completed" invalidates token for future writes.
 * Token can still be scanned for viewing after completion.
 */
deliveryLabelRouter.patch(
  "/scan/:token/status",
  validateRequest({
    params: TokenParamsSchema,
    body: UpdateStatusViaQrBodySchema,
  }),
  deliveryLabelController.updateStatusViaQrController,
);

export default deliveryLabelRouter;
