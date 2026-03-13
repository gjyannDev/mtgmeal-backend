"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const order_schema_1 = require("../order.schema");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const allergy_report_services_1 = require("../services/allergy-report.services");
const allergy_report_pdf_utils_1 = require("../utils/allergy-report-pdf.utils");
class AdminOrderController {
    constructor(adminOrderService) {
        this.adminOrderService = adminOrderService;
        // ============ Cancellation Request Controllers ============
        this.createCancellationRequestController = (0, catchError_utils_1.default)(async (req, res) => {
            const { subscriptionId, reason, reasonDetails } = req.body;
            const userId = req.userId;
            const cancellationRequest = await this.adminOrderService.createCancellationRequest({
                subscriptionId,
                userId: userId.toString(),
                reason,
                reasonDetails,
            });
            logs_utils_1.logger.info("Created cancellation request id=%s userId=%s", cancellationRequest._id, userId);
            return response_utils_1.default.created(res, cancellationRequest, "Cancellation request created successfully");
        });
        this.getCancellationRequestsController = (0, catchError_utils_1.default)(async (req, res) => {
            const { status, pageIndex = 0, pageSize = 10 } = req.query;
            const result = await this.adminOrderService.getCancellationRequests({
                status: status,
                pageIndex: Number(pageIndex),
                pageSize: Number(pageSize),
            });
            return response_utils_1.default.ok(res, result);
        });
        this.getCancellationRequestByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { requestId } = req.params;
            const request = await this.adminOrderService.getCancellationRequestById(requestId);
            return response_utils_1.default.ok(res, request);
        });
        this.processCancellationRequestController = (0, catchError_utils_1.default)(async (req, res) => {
            const { requestId } = req.params;
            const { status, adminNotes } = req.body;
            const processedBy = req.userId;
            const result = await this.adminOrderService.processCancellationRequest({
                requestId: requestId,
                status,
                adminNotes,
                processedBy: processedBy.toString(),
            });
            logs_utils_1.logger.info("Processed cancellation request id=%s status=%s by=%s", requestId, status, processedBy);
            return response_utils_1.default.ok(res, result, `Cancellation request ${status}`);
        });
        // ============ Delivered Orders Controllers ============
        this.getDeliveredOrdersController = (0, catchError_utils_1.default)(async (req, res) => {
            const { deliveryArea, deliveryWindow, startDate, endDate, pageIndex = 0, pageSize = 10, } = req.query;
            const result = await this.adminOrderService.getDeliveredOrders({
                deliveryArea: deliveryArea,
                deliveryWindow: deliveryWindow,
                startDate: startDate,
                endDate: endDate,
                pageIndex: Number(pageIndex),
                pageSize: Number(pageSize),
            });
            return response_utils_1.default.ok(res, result);
        });
        this.getDeliveredOrderByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { taskId } = req.params;
            const task = await this.adminOrderService.getDeliveredOrderById(taskId);
            return response_utils_1.default.ok(res, task);
        });
        // ============ Bulk Order Status Controllers ============
        this.bulkUpdateOrderStatusController = (0, catchError_utils_1.default)(async (req, res) => {
            const { orderIds, orderStatus } = req.body;
            const updatedOrders = await this.adminOrderService.bulkUpdateOrderStatus(orderIds, orderStatus);
            return response_utils_1.default.ok(res, updatedOrders, `Orders updated to ${orderStatus} successfully`);
        });
        this.bulkUpdateOrderStatusByFilterController = (0, catchError_utils_1.default)(async (req, res) => {
            const { kitchenDate, deliveryArea, deliveryWindow, customerNotes, orderStatus, } = req.body;
            const updatedOrders = await this.adminOrderService.bulkUpdateOrderStatusByFilter({
                kitchenDate,
                deliveryArea,
                deliveryWindow,
                customerNotes,
                orderStatus,
            });
            return response_utils_1.default.ok(res, updatedOrders, `Orders updated to ${orderStatus} successfully`);
        });
        // ============ On-Hold Orders Controllers ============
        this.getOnHoldOrdersController = (0, catchError_utils_1.default)(async (req, res) => {
            const { deliveryArea, deliveryWindow, pageIndex = 0, pageSize = 10, } = req.query;
            const result = await this.adminOrderService.getOnHoldOrders({
                deliveryArea: deliveryArea,
                deliveryWindow: deliveryWindow,
                pageIndex: Number(pageIndex),
                pageSize: Number(pageSize),
            });
            return response_utils_1.default.ok(res, result);
        });
        this.getOnHoldOrderByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { taskId } = req.params;
            const task = await this.adminOrderService.getOnHoldOrderById(taskId);
            return response_utils_1.default.ok(res, task);
        });
        this.cancelOnHoldTaskController = (0, catchError_utils_1.default)(async (req, res) => {
            const { taskId } = req.params;
            const { adminNotes } = req.body;
            const processedBy = req.userId;
            const result = await this.adminOrderService.cancelOnHoldTask({
                taskId: taskId,
                adminNotes,
                processedBy: processedBy.toString(),
            });
            logs_utils_1.logger.info("Cancelled on-hold task id=%s by=%s", taskId, processedBy);
            return response_utils_1.default.ok(res, result, "On-hold task cancelled successfully");
        });
        // ============ Allergy Report Controllers ============
        this.downloadAllergyReportController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = order_schema_1.AllergyReportQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const { kitchenDate, deliveryArea, deliveryWindow } = result.data;
            const reportData = await (0, allergy_report_services_1.getAllergyReportData)({
                kitchenDate,
                deliveryArea,
                deliveryWindow,
            });
            const pdfBuffer = await (0, allergy_report_pdf_utils_1.generateAllergyReportPdf)(reportData, kitchenDate);
            const filename = `allergy-exclusion-sheet-${kitchenDate}${deliveryWindow ? `-${deliveryWindow}` : ""}${deliveryArea ? `-${deliveryArea}` : ""}.pdf`;
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
            res.setHeader("Content-Length", pdfBuffer.length);
            return res.send(pdfBuffer);
        });
    }
}
exports.default = AdminOrderController;
