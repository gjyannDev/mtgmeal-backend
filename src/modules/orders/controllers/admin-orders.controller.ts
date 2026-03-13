import { Request, Response } from "express";
import AdminOrderService from "../services/admin-orders.services";
import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import { logger } from "@/utils/logs.utils";
import { AllergyReportQuerySchema } from "../order.schema";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST } from "@/constants/httpStatusCode";
import { getAllergyReportData } from "../services/allergy-report.services";
import { generateAllergyReportPdf } from "../utils/allergy-report-pdf.utils";

export default class AdminOrderController {
  constructor(private readonly adminOrderService: AdminOrderService) {}

  // ============ Cancellation Request Controllers ============
  createCancellationRequestController = catchErrors(async (req, res) => {
    const { subscriptionId, reason, reasonDetails } = req.body;
    const userId = req.userId;

    const cancellationRequest =
      await this.adminOrderService.createCancellationRequest({
        subscriptionId,
        userId: userId!.toString(),
        reason,
        reasonDetails,
      });

    logger.info(
      "Created cancellation request id=%s userId=%s",
      cancellationRequest._id,
      userId,
    );

    return response.created(
      res,
      cancellationRequest,
      "Cancellation request created successfully",
    );
  });

  getCancellationRequestsController = catchErrors(async (req, res) => {
    const { status, pageIndex = 0, pageSize = 10 } = req.query;

    const result = await this.adminOrderService.getCancellationRequests({
      status: status as any,
      pageIndex: Number(pageIndex),
      pageSize: Number(pageSize),
    });

    return response.ok(res, result);
  });

  getCancellationRequestByIdController = catchErrors(async (req, res) => {
    const { requestId } = req.params;

    const request = await this.adminOrderService.getCancellationRequestById(
      requestId as string,
    );

    return response.ok(res, request);
  });

  processCancellationRequestController = catchErrors(async (req, res) => {
    const { requestId } = req.params;
    const { status, adminNotes } = req.body;
    const processedBy = req.userId;

    const result = await this.adminOrderService.processCancellationRequest({
      requestId: requestId as string,
      status,
      adminNotes,
      processedBy: processedBy!.toString(),
    });

    logger.info(
      "Processed cancellation request id=%s status=%s by=%s",
      requestId,
      status,
      processedBy,
    );

    return response.ok(res, result, `Cancellation request ${status}`);
  });

  // ============ Delivered Orders Controllers ============
  getDeliveredOrdersController = catchErrors(async (req, res) => {
    const {
      deliveryArea,
      deliveryWindow,
      startDate,
      endDate,
      pageIndex = 0,
      pageSize = 10,
    } = req.query;

    const result = await this.adminOrderService.getDeliveredOrders({
      deliveryArea: deliveryArea as string | undefined,
      deliveryWindow: deliveryWindow as string | undefined,
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      pageIndex: Number(pageIndex),
      pageSize: Number(pageSize),
    });

    return response.ok(res, result);
  });

  getDeliveredOrderByIdController = catchErrors(async (req, res) => {
    const { taskId } = req.params;

    const task = await this.adminOrderService.getDeliveredOrderById(
      taskId as string,
    );

    return response.ok(res, task);
  });

  // ============ Bulk Order Status Controllers ============
  bulkUpdateOrderStatusController = catchErrors(async (req, res) => {
    const { orderIds, orderStatus } = req.body;

    const updatedOrders = await this.adminOrderService.bulkUpdateOrderStatus(
      orderIds,
      orderStatus,
    );

    return response.ok(
      res,
      updatedOrders,
      `Orders updated to ${orderStatus} successfully`,
    );
  });

  bulkUpdateOrderStatusByFilterController = catchErrors(async (req, res) => {
    const {
      kitchenDate,
      deliveryArea,
      deliveryWindow,
      customerNotes,
      orderStatus,
    } = req.body;

    const updatedOrders =
      await this.adminOrderService.bulkUpdateOrderStatusByFilter({
        kitchenDate,
        deliveryArea,
        deliveryWindow,
        customerNotes,
        orderStatus,
      });

    return response.ok(
      res,
      updatedOrders,
      `Orders updated to ${orderStatus} successfully`,
    );
  });

  // ============ On-Hold Orders Controllers ============
  getOnHoldOrdersController = catchErrors(async (req, res) => {
    const {
      deliveryArea,
      deliveryWindow,
      pageIndex = 0,
      pageSize = 10,
    } = req.query;

    const result = await this.adminOrderService.getOnHoldOrders({
      deliveryArea: deliveryArea as string | undefined,
      deliveryWindow: deliveryWindow as string | undefined,
      pageIndex: Number(pageIndex),
      pageSize: Number(pageSize),
    });

    return response.ok(res, result);
  });

  getOnHoldOrderByIdController = catchErrors(async (req, res) => {
    const { taskId } = req.params;

    const task = await this.adminOrderService.getOnHoldOrderById(
      taskId as string,
    );

    return response.ok(res, task);
  });

  cancelOnHoldTaskController = catchErrors(async (req, res) => {
    const { taskId } = req.params;
    const { adminNotes } = req.body;
    const processedBy = req.userId;

    const result = await this.adminOrderService.cancelOnHoldTask({
      taskId: taskId as string,
      adminNotes,
      processedBy: processedBy!.toString(),
    });

    logger.info("Cancelled on-hold task id=%s by=%s", taskId, processedBy);

    return response.ok(res, result, "On-hold task cancelled successfully");
  });

  // ============ Allergy Report Controllers ============
  downloadAllergyReportController = catchErrors(async (req, res: Response) => {
    const result = AllergyReportQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const { kitchenDate, deliveryArea, deliveryWindow } = result.data;

    const reportData = await getAllergyReportData({
      kitchenDate,
      deliveryArea,
      deliveryWindow,
    });

    const pdfBuffer = await generateAllergyReportPdf(reportData, kitchenDate);

    const filename = `allergy-exclusion-sheet-${kitchenDate}${deliveryWindow ? `-${deliveryWindow}` : ""}${deliveryArea ? `-${deliveryArea}` : ""}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);

    return res.send(pdfBuffer);
  });
}
