import { Response } from "express";
import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import DeliveryLabelService from "../services/delivery-label.services";
import {
  GenerateLabelsQuerySchema,
  TokenParamsSchema,
  UpdateStatusViaQrBodySchema,
} from "../delivery-label.schema";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST } from "@/constants/httpStatusCode";
import { generateLabelsPdf } from "../utils/label-pdf.utils";

export default class DeliveryLabelController {
  constructor(private readonly deliveryLabelService: DeliveryLabelService) {}

  /**
   * POST /delivery-labels/generate
   *
   * Generates delivery labels with QR codes for tasks matching filter criteria.
   * Returns JSON array of label data including base64 QR code images.
   * Admin endpoint for previewing labels before PDF download.
   */
  generateLabelsController = catchErrors(async (req, res) => {
    const result = GenerateLabelsQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { deliveryDate, deliveryWindow, deliveryArea } = result.data;

    const labelsResult = await this.deliveryLabelService.generateLabels({
      deliveryDate,
      deliveryWindow,
      deliveryArea,
    });

    return response.ok(res, labelsResult);
  });

  /**
   * GET /delivery-labels/download
   *
   * Generates and downloads PDF containing delivery labels.
   * PDF format: Letter size, 3 labels per page (4" x 6" each).
   * Content-Type is application/pdf for direct browser download.
   */
  downloadLabelsPdfController = catchErrors(async (req, res: Response) => {
    const result = GenerateLabelsQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { deliveryDate, deliveryWindow, deliveryArea } = result.data;

    const labelsResult = await this.deliveryLabelService.generateLabels({
      deliveryDate,
      deliveryWindow,
      deliveryArea,
    });

    appAssert(
      labelsResult.labels.length > 0,
      BAD_REQUEST,
      "No labels found for the specified criteria",
    );

    const pdfBuffer = await generateLabelsPdf(labelsResult.labels);

    const filename = `delivery-labels-${deliveryDate}${deliveryWindow ? `-${deliveryWindow}` : ""}${deliveryArea ? `-${deliveryArea}` : ""}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);

    return res.send(pdfBuffer);
  });

  /**
   * GET /delivery-labels/scan/:token
   *
   * Rider endpoint: Retrieves delivery details by scanning QR code token.
   * Validates token date (must be today) and logs scan in audit history.
   * Returns full delivery task details with customer and address info.
   * If token is "used", returns isReadOnly: true (can view but not update).
   */
  getDeliveryByTokenController = catchErrors(async (req, res) => {
    const paramsResult = TokenParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid token format");

    const riderId = (req as any).userId;
    const ipAddress =
      req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
      req.socket.remoteAddress;

    const details = await this.deliveryLabelService.getDeliveryDetailsByToken(
      paramsResult.data.token,
      riderId,
      ipAddress,
    );

    return response.ok(res, details);
  });

  /**
   * PATCH /delivery-labels/scan/:token/status
   *
   * Rider endpoint: Updates delivery task status via QR code.
   * Implements one-time write: status can only be changed to "completed" once.
   * After completion, token is marked as "used" and becomes read-only.
   *
   * Valid rider transitions:
   * - assigned -> out_for_delivery
   * - out_for_delivery -> completed
   * - out_for_delivery -> cancelled
   *
   * Logs status change in audit history with rider ID and timestamp.
   */
  updateStatusViaQrController = catchErrors(async (req, res) => {
    const paramsResult = TokenParamsSchema.safeParse(req.params);
    appAssert(paramsResult.success, BAD_REQUEST, "Invalid token format");

    const bodyResult = UpdateStatusViaQrBodySchema.safeParse(req.body);
    appAssert(bodyResult.success, BAD_REQUEST, "Invalid request body");

    const riderId = (req as any).userId;
    const ipAddress =
      req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
      req.socket.remoteAddress;

    const result = await this.deliveryLabelService.updateStatusViaQr({
      token: paramsResult.data.token,
      status: bodyResult.data.status,
      riderId,
      notes: bodyResult.data.notes,
      holdReason: bodyResult.data.holdReason,
      ipAddress,
      proofOfDeliveryUrl: bodyResult.data.proofOfDeliveryUrl,
    });

    return response.ok(res, result);
  });
}
