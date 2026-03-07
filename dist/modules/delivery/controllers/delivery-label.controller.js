"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const delivery_label_schema_1 = require("../delivery-label.schema");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const label_pdf_utils_1 = require("../utils/label-pdf.utils");
class DeliveryLabelController {
    constructor(deliveryLabelService) {
        this.deliveryLabelService = deliveryLabelService;
        /**
         * POST /delivery-labels/generate
         *
         * Generates delivery labels with QR codes for tasks matching filter criteria.
         * Returns JSON array of label data including base64 QR code images.
         * Admin endpoint for previewing labels before PDF download.
         */
        this.generateLabelsController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_label_schema_1.GenerateLabelsQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { deliveryDate, deliveryWindow, deliveryArea } = result.data;
            const labelsResult = await this.deliveryLabelService.generateLabels({
                deliveryDate,
                deliveryWindow,
                deliveryArea,
            });
            return response_utils_1.default.ok(res, labelsResult);
        });
        /**
         * GET /delivery-labels/download
         *
         * Generates and downloads PDF containing delivery labels.
         * PDF format: Letter size, 3 labels per page (4" x 6" each).
         * Content-Type is application/pdf for direct browser download.
         */
        this.downloadLabelsPdfController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = delivery_label_schema_1.GenerateLabelsQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { deliveryDate, deliveryWindow, deliveryArea } = result.data;
            const labelsResult = await this.deliveryLabelService.generateLabels({
                deliveryDate,
                deliveryWindow,
                deliveryArea,
            });
            (0, appAssert_utils_1.default)(labelsResult.labels.length > 0, httpStatusCode_1.BAD_REQUEST, "No labels found for the specified criteria");
            const pdfBuffer = await (0, label_pdf_utils_1.generateLabelsPdf)(labelsResult.labels);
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
        this.getDeliveryByTokenController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_label_schema_1.TokenParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid token format");
            const riderId = req.userId;
            const ipAddress = req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
                req.socket.remoteAddress;
            const details = await this.deliveryLabelService.getDeliveryDetailsByToken(paramsResult.data.token, riderId, ipAddress);
            return response_utils_1.default.ok(res, details);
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
        this.updateStatusViaQrController = (0, catchError_utils_1.default)(async (req, res) => {
            const paramsResult = delivery_label_schema_1.TokenParamsSchema.safeParse(req.params);
            (0, appAssert_utils_1.default)(paramsResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid token format");
            const bodyResult = delivery_label_schema_1.UpdateStatusViaQrBodySchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(bodyResult.success, httpStatusCode_1.BAD_REQUEST, "Invalid request body");
            const riderId = req.userId;
            const ipAddress = req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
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
            return response_utils_1.default.ok(res, result);
        });
    }
}
exports.default = DeliveryLabelController;
