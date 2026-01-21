import crypto from "crypto";
import mongoose from "mongoose";
import QRCode from "qrcode";
import BaseService from "@/shared/BaseService";
import DeliveryLabelRepository from "../repository/delivery-label.repository";
import DeliveryTaskRepository from "../repository/delivery-task.repository";
import {
  GenerateLabelsParams,
  GenerateLabelsResult,
  IDeliveryLabelDocument,
  LabelData,
  LabelTokenStatus,
  QrScanAction,
  UpdateStatusViaQrParams,
  ValidateTokenResult,
} from "../types/delivery-label.types";
import {
  DeliveryTaskStatus,
  IDeliveryTaskDocument,
} from "../types/delivery-task.types";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, FORBIDDEN, NOT_FOUND } from "@/constants/httpStatusCode";
import AppErrorCode from "@/constants/appErrorCode";
import { APP_ORIGIN } from "@/config/env";

export default class DeliveryLabelService {
  private readonly deliveryLabelCrud: BaseService<IDeliveryLabelDocument>;
  private readonly deliveryTaskCrud: BaseService<IDeliveryTaskDocument>;

  constructor(
    private readonly deliveryLabelRepository: DeliveryLabelRepository,
    private readonly deliveryTaskRepository: DeliveryTaskRepository,
  ) {
    this.deliveryLabelCrud = new BaseService<IDeliveryLabelDocument>(
      deliveryLabelRepository,
    );
    this.deliveryTaskCrud = new BaseService<IDeliveryTaskDocument>(
      deliveryTaskRepository,
    );
  }

  /**
   * Generates a cryptographically secure random token (64 hex characters / 32 bytes).
   * This token is used in QR codes and provides enough entropy to prevent guessing.
   */
  private generateToken = (): string => {
    return crypto.randomBytes(32).toString("hex");
  };

  /**
   * Generates QR code as a data URL (base64 PNG).
   * The QR encodes a URL that riders scan to access delivery details.
   * URL format: {APP_ORIGIN}/rider/delivery/{token}
   */
  private generateQrCodeDataUrl = async (token: string): Promise<string> => {
    const url = `${APP_ORIGIN}/rider/delivery/${token}`;
    return QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 200,
    });
  };

  /**
   * Returns today's date in YYYY-MM-DD format for validation comparisons.
   */
  private getTodayDate = (): string => {
    return new Date().toISOString().split("T")[0];
  };

  /**
   * Validates status transitions for delivery tasks when updating via QR.
   * Riders can only transition through: assigned -> out_for_delivery -> completed.
   * Returns true if the transition is allowed.
   */
  private isValidRiderStatusTransition = (
    currentStatus: DeliveryTaskStatus,
    newStatus: DeliveryTaskStatus,
  ): boolean => {
    const validTransitions: Record<DeliveryTaskStatus, DeliveryTaskStatus[]> = {
      [DeliveryTaskStatus.Pending]: [],
      [DeliveryTaskStatus.Assigned]: [DeliveryTaskStatus.OutForDelivery],
      [DeliveryTaskStatus.OutForDelivery]: [
        DeliveryTaskStatus.Completed,
        DeliveryTaskStatus.Cancelled,
      ],
      [DeliveryTaskStatus.Completed]: [],
      [DeliveryTaskStatus.Cancelled]: [],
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
            select: "mealPlanName amount meals customerNotes",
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
      },
    });

    const labels: LabelData[] = [];

    for (const task of tasks) {
      const existingLabel = await this.deliveryLabelCrud.findOne({
        filter: { deliveryTaskId: task._id },
      });

      let label: any;

      if (existingLabel) {
        if (
          existingLabel.validDate !== deliveryDate ||
          existingLabel.tokenStatus === LabelTokenStatus.Expired
        ) {
          const newToken = this.generateToken();
          label = await this.deliveryLabelCrud.findByIdAndUpdate({
            id: existingLabel._id.toString(),
            update: {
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
        const newToken = this.generateToken();
        label = await this.deliveryLabelRepository.create({
          deliveryTaskId: task._id,
          token: newToken,
          validDate: deliveryDate,
          tokenStatus: LabelTokenStatus.Active,
          usedAt: null,
          generatedAt: new Date(),
          scanHistory: [],
        } as any);
      }

      const address = task.addressId as any;
      const orderIds = task.orderIds as any[];
      const qrCodeDataUrl = await this.generateQrCodeDataUrl(label.token);

      labels.push({
        labelId: label._id.toString(),
        token: label.token,
        taskId: task._id.toString(),
        orderId: orderIds[0]?._id?.toString() || "",
        orderIds: orderIds.map((o) => o._id.toString()),
        orderCount: orderIds.length,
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
        mealPlanName: task.mealPlanName || "",
        qrCodeDataUrl,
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
   * 1. Token must exist in database
   * 2. Token's validDate must match today's date (QR only works on delivery day)
   * 3. Token status determines read-only mode:
   *    - Active: Can view AND update status
   *    - Used: Can only view (read-only mode)
   *    - Expired: Invalid, cannot be used
   *
   * Returns validation result with isReadOnly flag for frontend to handle.
   */
  validateToken = async (token: string): Promise<ValidateTokenResult> => {
    const label = await this.deliveryLabelCrud.findOne({
      filter: { token },
    });

    if (!label) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "Invalid QR code token",
      };
    }

    const today = this.getTodayDate();

    if (label.validDate !== today) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: `QR code is only valid for ${label.validDate}. Today is ${today}.`,
      };
    }

    if (label.tokenStatus === LabelTokenStatus.Expired) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: "QR code has expired",
      };
    }

    const deliveryTask = await this.deliveryTaskRepository.findById({
      id: label.deliveryTaskId.toString(),
      options: {
        populate: [
          {
            path: "orderIds",
            select: "mealPlanName amount meals deliveryDate",
          },
          {
            path: "addressId",
            select: "fullName phone email line1 line2 city state postalCode",
          },
          {
            path: "assignedRiderId",
            select: "riderName phoneNumber",
          },
        ],
      },
    });

    return {
      isValid: true,
      isReadOnly: label.tokenStatus === LabelTokenStatus.Used,
      label,
      deliveryTask,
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

    await this.deliveryLabelRepository.findByIdAndUpdate({
      id: validation.label!._id.toString(),
      update: {
        $push: {
          scanHistory: {
            scannedAt: new Date(),
            riderId: riderId ? new mongoose.Types.ObjectId(riderId) : null,
            action: QrScanAction.View,
            ipAddress,
          },
        },
      } as any,
    });

    return {
      isReadOnly: validation.isReadOnly,
      deliveryTask: validation.deliveryTask,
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
    ipAddress,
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

    return this.deliveryLabelCrud.withTransaction(async (session) => {
      const previousStatus = task.taskStatus;
      const updateData: Record<string, unknown> = {
        taskStatus: newStatus,
      };

      if (notes) {
        updateData.notes = notes;
      }

      if (newStatus === DeliveryTaskStatus.Completed) {
        updateData.completedAt = new Date();
      }

      await this.deliveryTaskRepository.findByIdAndUpdate({
        id: task._id.toString(),
        update: updateData,
        options: { session },
      });

      const labelUpdate: Record<string, unknown> = {};

      if (newStatus === DeliveryTaskStatus.Completed) {
        labelUpdate.tokenStatus = LabelTokenStatus.Used;
        labelUpdate.usedAt = new Date();
      }

      await this.deliveryLabelRepository.updateOne({
        filter: { _id: validation.label!._id },
        update: {
          $set: labelUpdate,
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
   * Expires all labels for a given date that are still active.
   * Should be called by a scheduled job at end of day to clean up unused tokens.
   */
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

  /**
   * Gets label by delivery task ID (admin utility).
   */
  getLabelByTaskId = async (taskId: string) => {
    return this.deliveryLabelCrud.findOne({
      filter: { deliveryTaskId: new mongoose.Types.ObjectId(taskId) },
    });
  };
}
