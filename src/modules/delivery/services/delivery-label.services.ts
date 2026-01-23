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
  QrTokenPayload,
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
import { APP_ORIGIN, QR_CODE_JWT_SECRET } from "@/config/env";
import jwt from "jsonwebtoken";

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

  /**
   * Verifies a JWT token and returns the decoded payload.
   * Returns null if verification fails.
   */
  private verifyJsonWebToken = (token: string): QrTokenPayload | null => {
    try {
      const decoded = jwt.verify(token, QR_CODE_JWT_SECRET) as QrTokenPayload;
      return decoded;
    } catch {
      return null;
    }
  };

  /**
   * Generates QR code as a data URL (base64 PNG).
   * The QR encodes a URL that riders scan to access delivery details.
   * URL format: {APP_ORIGIN}/rider/delivery/{token}
   */
  private generateQrCodeDataUrl = async (token: string): Promise<string> => {
    return await QRCode.toDataURL(token, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 300,
      margin: 1,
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

    // Step 4: Check valid date
    const today = this.getTodayDate();

    if (label.validDate !== today) {
      return {
        isValid: false,
        isReadOnly: true,
        errorMessage: `QR code is only valid for ${label.validDate}. Today is ${today}.`,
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

    // Step 6: Fetch delivery task with populated relations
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

  getLabelByTaskId = async (taskId: string) => {
    return this.deliveryLabelCrud.findOne({
      filter: { deliveryTaskId: new mongoose.Types.ObjectId(taskId) },
    });
  };
}
