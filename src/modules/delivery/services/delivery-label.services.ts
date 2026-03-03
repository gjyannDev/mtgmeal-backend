import mongoose from "mongoose";
import QRCode from "qrcode";
import { DateTime } from "luxon";
import BaseService from "@/shared/BaseService";
import DeliveryLabelRepository from "../repository/delivery-label.repository";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import {
  OrderStatus,
  IOrderDocument,
} from "@/modules/orders/types/orders.types";
import {
  GenerateLabelsParams,
  GenerateLabelsResult,
  IDeliveryLabelDocument,
  LabelData,
  LabelTokenStatus,
  QrScanAction,
  QrTokenPayload,
  UpdateStatusViaQrParams,
  ValidateTokenResult,
} from "../types/delivery-label.types";
import {
  DeliveryTaskStatus,
  IDeliveryTaskDocument,
} from "../types/delivery-task.types";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, FORBIDDEN } from "@/constants/httpStatusCode";
import AppErrorCode from "@/constants/appErrorCode";
import { QR_CODE_JWT_SECRET } from "@/config/env";
import jwt from "jsonwebtoken";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationService from "@/modules/notifications/services/notification.services";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { sseService } from "@/modules/notifications/config/sse.instance";
import { logger } from "@/utils/logs.utils";
import UserRepository from "@/modules/user/repository/user.repository";
import AddressRepository from "@/modules/user/repository/address.repository";

export default class DeliveryLabelService {
  private readonly deliveryLabelCrud: BaseService<IDeliveryLabelDocument>;
  private readonly deliveryTaskCrud: BaseService<IDeliveryTaskDocument>;
  private readonly orderCrud: BaseService<IOrderDocument>;

  constructor(
    private readonly deliveryLabelRepository: DeliveryLabelRepository,
    private readonly deliveryTaskRepository: DeliveryTaskRepository,
    private readonly orderRepository: OrderRepository,
  ) {
    this.deliveryLabelCrud = new BaseService<IDeliveryLabelDocument>(
      deliveryLabelRepository,
    );
    this.deliveryTaskCrud = new BaseService<IDeliveryTaskDocument>(
      deliveryTaskRepository,
    );
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
  }

  private generateJsonWebToken = (
    labelId: string,
    assignedRiderId: string | mongoose.Types.ObjectId,
    deliveryArea: string,
    deliveryWindow: string,
  ): string => {
    const payload: Omit<QrTokenPayload, "iat"> = {
      labelId,
      assignedRiderId: assignedRiderId.toString(),
      purpose: "qr-scan-validation",
      deliveryArea,
      deliveryWindow,
      role: "rider",
    };

    return jwt.sign(payload, QR_CODE_JWT_SECRET);
  };

  private verifyJsonWebToken = (token: string): QrTokenPayload | null => {
    try {
      const decoded = jwt.verify(token, QR_CODE_JWT_SECRET) as QrTokenPayload;
      return decoded;
    } catch {
      return null;
    }
  };

  private generateQrCodeDataUrl = async (token: string): Promise<string> => {
    return await QRCode.toDataURL(token, {
      errorCorrectionLevel: "L",
      type: "image/png",
      width: 300,
      margin: 4,
    });
  };

  private isValidRiderStatusTransition = (
    currentStatus: DeliveryTaskStatus,
    newStatus: DeliveryTaskStatus,
  ): boolean => {
    const validTransitions: Record<DeliveryTaskStatus, DeliveryTaskStatus[]> = {
      [DeliveryTaskStatus.Pending]: [],
      [DeliveryTaskStatus.Assigned]: [DeliveryTaskStatus.OutForDelivery],
      [DeliveryTaskStatus.OutForDelivery]: [
        DeliveryTaskStatus.Completed,
        DeliveryTaskStatus.OnHold,
      ],
      [DeliveryTaskStatus.Completed]: [],
      [DeliveryTaskStatus.Cancelled]: [],
      [DeliveryTaskStatus.OnHold]: [],
    };

    return validTransitions[currentStatus]?.includes(newStatus) ?? false;
  };

  /**
   * Generates delivery labels with QR codes for tasks matching the filter criteria.
   *
   * Process:
   * 1. Query delivery tasks by date, window (optional), and area (optional)
   * 2. Filter to tasks that are assigned or out_for_delivery (ready for delivery)
   * 3. For each task, either retrieve existing label or create new one with unique token
   * 4. Populate order, customer, and address details
   * 5. Generate QR code data URL for each label
   *
   * Returns array of label data objects ready for PDF generation.
   */
  generateLabels = async ({
    deliveryDate,
    deliveryWindow,
    deliveryArea,
  }: GenerateLabelsParams): Promise<GenerateLabelsResult> => {
    const filter: Record<string, unknown> = {
      deliveryDate,
      taskStatus: {
        $in: [DeliveryTaskStatus.Assigned, DeliveryTaskStatus.OutForDelivery],
      },
    };

    if (deliveryWindow) filter.deliveryWindow = deliveryWindow;
    if (deliveryArea) filter.deliveryArea = deliveryArea;

    const tasks = await this.deliveryTaskRepository.findAllDataInCollection({
      filter,
      options: {
        populate: [
          {
            path: "orderIds",
          },
          {
            path: "addressId",
            select: "fullName phone line1 line2 city state postalCode",
          },
          {
            path: "userId",
            select: "email",
          },
        ],
        sort: { routeSequence: 1 },
        lean: true,
      },
    });

    const labelsWithoutQr: Omit<LabelData, "qrCodeDataUrl">[] = [];

    for (const task of tasks) {
      const address = task.addressId as any;
      const orderIds = task.orderIds as any[];
      const totalBags = orderIds.length;

      for (let bagIndex = 0; bagIndex < orderIds.length; bagIndex++) {
        const order = orderIds[bagIndex];
        const orderId = order._id;

        const existingLabel = await this.deliveryLabelCrud.findOne({
          filter: { orderId },
        });

        let label: any;

        if (existingLabel) {
          if (
            existingLabel.validDate !== deliveryDate ||
            existingLabel.tokenStatus === LabelTokenStatus.Expired
          ) {
            // Generate new token with existing label ID
            const newToken = this.generateJsonWebToken(
              existingLabel._id.toString(),
              task?.assignedRiderId ?? "",
              deliveryArea ?? "",
              deliveryWindow ?? "",
            );
            label = await this.deliveryLabelCrud.findByIdAndUpdate({
              id: existingLabel._id.toString(),
              update: {
                deliveryTaskId: task._id,
                token: newToken,
                validDate: deliveryDate,
                tokenStatus: LabelTokenStatus.Active,
                usedAt: null,
                generatedAt: new Date(),
                scanHistory: [],
              },
            });
          } else {
            label = existingLabel;
          }
        } else {
          // Create label first with placeholder token
          const newLabel = await this.deliveryLabelRepository.create({
            deliveryTaskId: task._id,
            orderId,
            token: "pending", // Temporary placeholder
            validDate: deliveryDate,
            tokenStatus: LabelTokenStatus.Active,
            usedAt: null,
            generatedAt: new Date(),
            scanHistory: [],
          } as any);

          // Generate token with the new label ID
          const newToken = this.generateJsonWebToken(
            newLabel._id.toString(),
            task?.assignedRiderId ?? "",
            deliveryArea ?? "",
            deliveryWindow ?? "",
          );

          // Update label with actual token
          label = await this.deliveryLabelCrud.findByIdAndUpdate({
            id: newLabel._id.toString(),
            update: { token: newToken },
          });
        }

        // Collect label data without QR code first (QR codes are generated in parallel below)
        labelsWithoutQr.push({
          labelId: label._id.toString(),
          token: label.token,
          taskId: task._id.toString(),
          orderId: orderId.toString(),
          orderIds: orderIds.map((o: any) => o._id.toString()),
          orderCount: totalBags,
          bagNumber: bagIndex + 1,
          totalBags,
          customerName: address?.fullName || "N/A",
          customerPhone: address?.phone || "N/A",
          deliveryAddress: {
            line1: address?.line1 || "",
            line2: address?.line2 || "",
            city: address?.city || "",
            state: address?.state || "",
            postalCode: address?.postalCode || "",
          },
          deliveryDate: task.deliveryDate,
          deliveryWindow: task.deliveryWindow,
          deliveryArea: task.deliveryArea,
          specialInstructions: task.notes || undefined,
          mealPlanName: order.mealPlanName || task.mealPlanName || "",
          meals: (order.meals || []).map((m: any) => ({
            slot: m.slot,
            mealName: m.snapshot?.mealName || "",
            mealId: m.snapshot?.mealId?.toString() || "",
            nutritional: m.snapshot?.nutritional ?? undefined,
          })),
          routeSequence: task.routeSequence ?? null,
        });
      }
    }

    // Generate QR codes in parallel batches for performance at scale
    const QR_BATCH_SIZE = 50;
    const labels: LabelData[] = [];

    for (let i = 0; i < labelsWithoutQr.length; i += QR_BATCH_SIZE) {
      const batch = labelsWithoutQr.slice(i, i + QR_BATCH_SIZE);
      const qrCodes = await Promise.all(
        batch.map((l) => this.generateQrCodeDataUrl(l.token)),
      );
      batch.forEach((l, idx) => {
        labels.push({ ...l, qrCodeDataUrl: qrCodes[idx] });
      });
    }

    return {
      labels,
      totalCount: labels.length,
      generatedAt: new Date(),
    };
  };

  /**
   * Validates a QR token and returns validation result with delivery task details.
   *
   * Validation rules:
   * 1. JWT signature must be valid
   * 2. Token must exist in database and match the labelId from JWT
   * 3. Token's validDate must match today's date (QR only works on delivery day)
   * 4. Token status determines read-only mode:
   *    - Active: Can view AND update status
   *    - Used: Can only view (read-only mode)
   *    - Expired: Invalid, cannot be used
   *
   * Returns validation result with isReadOnly flag for frontend to handle.
   */
  validateToken = async (token: string): Promise<ValidateTokenResult> => {
    // Step 1: Verify JWT signature
    const decoded = this.verifyJsonWebToken(token);

    if (!decoded) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "Invalid or tampered QR code token",
      };
    }

    // Step 2: Find label by ID from JWT payload
    const label = await this.deliveryLabelCrud.findOne({
      filter: { _id: new mongoose.Types.ObjectId(decoded.labelId) },
    });

    if (!label) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "QR code label not found",
      };
    }

    // Step 3: Verify the token matches what's stored (prevents token reuse after regeneration)
    if (label.token !== token) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage:
          "QR code has been regenerated. Please use the new QR code.",
      };
    }

    // Step 4: Check if token is within 72 hours from creation
    const VALID_HOURS = 72;
    const createdAt = new Date(label.createdAt);
    const now = new Date();
    const hoursDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

    if (hoursDiff > VALID_HOURS) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: `QR code has expired. Valid for ${VALID_HOURS} hours from creation.`,
      };
    }

    // Step 5: Check token status
    if (label.tokenStatus === LabelTokenStatus.Expired) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "QR code has expired",
      };
    }

    // Step 6: Fetch the delivery task for status operations
    const deliveryTask = await this.deliveryTaskCrud.findOne({
      filter: { _id: label.deliveryTaskId },
    });

    if (!deliveryTask) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "Delivery task not found for this QR code",
      };
    }

    return {
      isValid: true,
      isReadOnly: label.tokenStatus === LabelTokenStatus.Used,
      label,
      deliveryTask,
      decodedPayload: decoded,
    };
  };

  /**
   * Retrieves complete delivery details by scanning QR token.
   * Used by rider mobile app when QR is scanned.
   *
   * Process:
   * 1. Validate the token (date check, status check)
   * 2. Log the scan in scanHistory for audit trail
   * 3. Return full delivery task details with populated relations
   *
   * Throws error if token is invalid or expired.
   */
  getDeliveryDetailsByToken = async (
    token: string,
    riderId?: string,
    ipAddress?: string,
  ) => {
    const validation = await this.validateToken(token);

    appAssert(
      validation.isValid,
      BAD_REQUEST,
      validation.errorMessage || "Invalid token",
      AppErrorCode.QR_TOKEN_INVALID,
    );

    // Note: Completed/cancelled tasks can still be viewed (isReadOnly will be true)
    // The updateStatusViaQr method enforces the read-only protection for status changes

    // Use updateOne with $push to add scan history entry
    await this.deliveryLabelRepository.updateOne({
      filter: { _id: validation.label!._id },
      update: {
        $push: {
          scanHistory: {
            scannedAt: new Date(),
            riderId: riderId ? new mongoose.Types.ObjectId(riderId) : null,
            action: QrScanAction.View,
            ipAddress,
          },
        },
      },
    });

    return {
      isReadOnly: validation.isReadOnly,
      deliveryTaskId: validation.label!.deliveryTaskId,
      orderId: validation.label!.orderId,
      tokenStatus: validation.label!.tokenStatus,
    };
  };

  /**
   * Updates delivery task status via QR code scan (rider workflow).
   *
   * One-time write rule:
   * - When status changes to "completed", the token is marked as "used"
   * - A used token cannot change status again (read-only mode)
   * - Token can still be scanned for viewing after being used
   *
   * Process:
   * 1. Validate token (must be active, valid date)
   * 2. Validate status transition (riders have limited transitions)
   * 3. Update delivery task status
   * 4. If completed: mark token as used, set completedAt
   * 5. Log the status change in scanHistory
   *
   * Throws error if token is used, expired, or transition is invalid.
   */
  updateStatusViaQr = async ({
    token,
    status,
    riderId,
    notes,
    holdReason,
    ipAddress,
    proofOfDeliveryUrl,
  }: UpdateStatusViaQrParams) => {
    const validation = await this.validateToken(token);

    appAssert(
      validation.isValid,
      BAD_REQUEST,
      validation.errorMessage || "Invalid token",
      AppErrorCode.QR_TOKEN_INVALID,
    );

    appAssert(
      !validation.isReadOnly,
      FORBIDDEN,
      "This delivery has already been completed. Status cannot be changed.",
      AppErrorCode.QR_TOKEN_ALREADY_USED,
    );

    const task = validation.deliveryTask!;
    const newStatus = status as DeliveryTaskStatus;

    appAssert(
      this.isValidRiderStatusTransition(task.taskStatus, newStatus),
      BAD_REQUEST,
      `Cannot change status from "${task.taskStatus}" to "${newStatus}"`,
      AppErrorCode.INVALID_STATUS_TRANSITION,
    );

    // Map task status to order status for synchronization
    const orderStatusMap: Record<DeliveryTaskStatus, OrderStatus> = {
      [DeliveryTaskStatus.Pending]: OrderStatus.Prepared,
      [DeliveryTaskStatus.Assigned]: OrderStatus.Assigned,
      [DeliveryTaskStatus.OutForDelivery]: OrderStatus.OutForDelivery,
      [DeliveryTaskStatus.Completed]: OrderStatus.Delivered,
      [DeliveryTaskStatus.Cancelled]: OrderStatus.Cancelled,
      [DeliveryTaskStatus.OnHold]: OrderStatus.OnHold,
    };

    return this.deliveryLabelCrud.withTransaction(async (session) => {
      const previousStatus = task.taskStatus;

      // ── All status changes are task-level ────────────────────────────
      // Scanning ANY one QR for a stop affects the whole task + all its orders.
      // (Same behaviour for out_for_delivery, completed, and cancelled.)
      const taskUpdateData: Record<string, unknown> = {
        taskStatus: newStatus,
      };
      if (notes) taskUpdateData.notes = notes;

      if (newStatus === DeliveryTaskStatus.Completed) {
        taskUpdateData.completedAt = new Date();
        if (proofOfDeliveryUrl)
          taskUpdateData.proofOfDeliveryUrl = proofOfDeliveryUrl;
      }

      if (newStatus === DeliveryTaskStatus.OnHold) {
        if (holdReason) taskUpdateData.holdReason = holdReason;
        if (!task.originalDeliveryDate) {
          taskUpdateData.originalDeliveryDate = task.deliveryDate;
        }
      }

      await this.deliveryTaskRepository.findByIdAndUpdate({
        id: task._id.toString(),
        update: taskUpdateData,
        options: { session },
      });

      // Sync ALL orders in the task
      if (task.orderIds && task.orderIds.length > 0) {
        await this.orderRepository.updateMany({
          filter: { _id: { $in: task.orderIds } },
          update: { $set: { orderStatus: orderStatusMap[newStatus] } },
          options: { session },
        });
      }

      // ── On-Hold: reschedule orders for the next day ──────────────────
      if (newStatus === DeliveryTaskStatus.OnHold && task.orderIds?.length) {
        await this.rescheduleOnHoldOrders(task, session);
      }

      // Mark ALL labels for this task as Used when completed, log scan on all
      const labelSetFields: Record<string, unknown> =
        newStatus === DeliveryTaskStatus.Completed
          ? { tokenStatus: LabelTokenStatus.Used, usedAt: new Date() }
          : {};

      await this.deliveryLabelRepository.updateMany({
        filter: { deliveryTaskId: task._id },
        update: {
          ...(Object.keys(labelSetFields).length
            ? { $set: labelSetFields }
            : {}),
          $push: {
            scanHistory: {
              scannedAt: new Date(),
              riderId: riderId ? new mongoose.Types.ObjectId(riderId) : null,
              action: QrScanAction.StatusUpdate,
              previousStatus,
              newStatus,
              ipAddress,
            },
          },
        },
        options: { session },
      });

      const updatedTask = await this.deliveryTaskRepository.findById({
        id: task._id.toString(),
        options: {
          populate: [
            { path: "orderIds", select: "mealPlanName amount" },
            { path: "addressId", select: "fullName phone line1 city" },
          ],
        },
      });

      return {
        success: true,
        message: `Status updated to "${newStatus}"`,
        deliveryTask: updatedTask,
        isNowReadOnly: newStatus === DeliveryTaskStatus.Completed,
      };
    });
  };

  /**
   * Reschedules on-hold orders for the next delivery day.
   *
   * Clean reset approach:
   * - All reschedulable orders are fully detached from the current task
   *   (deliveryTaskId = null, orderStatus = Prepared, deliveryDate = next day)
   *   so the normal grouping/assignment flow picks them up fresh with no conflicts.
   * - If holdAttempts >= 2: keeps order as on_hold for manual admin cancellation (no reschedule).
   */
  private rescheduleOnHoldOrders = async (
    task: IDeliveryTaskDocument,
    session: mongoose.ClientSession,
  ) => {
    const orders = await this.orderRepository.findAllDataInCollection({
      filter: { _id: { $in: task.orderIds } },
      options: { session, lean: true },
    });

    // Next delivery day in Asia/Manila timezone
    const nextDeliveryDate = DateTime.fromISO(task.deliveryDate, {
      zone: "Asia/Manila",
    })
      .plus({ days: 1 })
      .toISODate()!;

    const rescheduableOrderIds: mongoose.Types.ObjectId[] = [];
    const secondAttemptOrders: any[] = [];

    for (const order of orders) {
      const newAttempts = (order.holdAttempts || 0) + 1;

      if (newAttempts >= 2) {
        // 2nd failed attempt — flag for admin, do NOT reschedule
        secondAttemptOrders.push(order);
        await this.orderRepository.updateOne({
          filter: { _id: order._id },
          update: { $set: { holdAttempts: newAttempts } },
          options: { session },
        });
      } else {
        // 1st attempt — full reset for clean re-grouping
        rescheduableOrderIds.push(order._id);
        const updateData: Record<string, unknown> = {
          holdAttempts: newAttempts,
          deliveryDate: nextDeliveryDate,
          deliveryTaskId: null,
          orderStatus: OrderStatus.Scheduled,
        };
        if (!order.originalDeliveryDate) {
          updateData.originalDeliveryDate = order.deliveryDate;
        }

        await this.orderRepository.updateOne({
          filter: { _id: order._id },
          update: { $set: updateData },
          options: { session },
        });
      }
    }

    // Clean up the on-hold task: remove rescheduled orders, clear rider
    // Keep original deliveryDate so it stays as an audit record on its original day
    if (rescheduableOrderIds.length > 0) {
      await this.deliveryTaskRepository.updateOne({
        filter: { _id: task._id },
        update: {
          $pull: { orderIds: { $in: rescheduableOrderIds } },
          $set: { assignedRiderId: null },
        },
        options: { session },
      });
    }

    // Fire notification for second-attempt orders (non-blocking)
    if (secondAttemptOrders.length > 0) {
      this.fireOnHoldSecondAttemptNotification(task).catch((err) => {
        logger.warn(
          "Failed to send on-hold second attempt notification for task %s: %s",
          task._id,
          (err as Error)?.message ?? err,
        );
      });
    }
  };

  /**
   * Sends admin notification when a delivery fails for the second time.
   * This is called asynchronously (non-blocking) after the transaction commits.
   */
  private fireOnHoldSecondAttemptNotification = async (
    task: IDeliveryTaskDocument,
  ) => {
    const notificationRepository = new NotificationRepository();
    const notificationService = new NotificationService(
      notificationRepository,
      sseService,
    );
    const notificationHandler = new NotificationHandler(notificationService);

    const userRepository = new UserRepository();
    const addressRepository = new AddressRepository();

    const user = await userRepository.findById({
      id: task.userId.toString(),
      options: { select: "email", lean: true },
    });

    const address = await addressRepository.findOne({
      filter: { userId: task.userId, isDefault: true },
      options: { select: "fullName", lean: true },
    });

    const customerName =
      address?.fullName || user?.email?.split("@")[0] || "Customer";
    const customerEmail = user?.email || "unknown";

    await notificationHandler.createOnHoldSecondAttemptNotification({
      taskId: task._id.toString(),
      customerName,
      customerEmail,
      deliveryDate: task.deliveryDate,
      originalDeliveryDate: task.originalDeliveryDate || task.deliveryDate,
      holdReason: task.holdReason,
      mealPlanName: task.mealPlanName || "Meal Plan",
    });
  };

  expireLabelsForDate = async (date: string) => {
    return this.deliveryLabelRepository.updateMany({
      filter: {
        validDate: date,
        tokenStatus: LabelTokenStatus.Active,
      },
      update: {
        $set: { tokenStatus: LabelTokenStatus.Expired },
      },
    });
  };

  getLabelsByTaskId = async (taskId: string) => {
    return this.deliveryLabelRepository.findAllDataInCollection({
      filter: { deliveryTaskId: new mongoose.Types.ObjectId(taskId) },
    });
  };
}
