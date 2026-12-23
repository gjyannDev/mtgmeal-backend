import mongoose from "mongoose";
import BaseService from "@/shared/BaseService";
import CancellationRequestRepository from "../repository/cancellation-request.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import OrderRepository from "../repository/order.repository";
import DeliveryTaskRepository from "@/modules/delivery/repository/delivery-task.repository";
import {
  CancellationReason,
  CancellationRequestStatus,
  CreateCancellationRequestParams,
  GetCancellationRequestsParams,
  ICancellationRequestDocument,
  ProcessCancellationRequestParams,
  RefundCalculation,
} from "../types/cancellation-request.types";
import {
  ISubscriptionDocument,
  OrderStatus,
  SubscriptionStatus,
} from "../types/orders.types";
import { parseEncodedQueryDateToISO } from "../utils/date.orders.utils";
import { DeliveryTaskStatus } from "@/modules/delivery/types/delivery-task.types";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import AppErrorCode from "@/constants/appErrorCode";
import { createPaymongoRefundService } from "@/modules/payments/services/payment.services";
import { PaymongoRefundResponse } from "@/modules/payments/payment.schema";
import UserRepository from "@/modules/user/repository/user.repository";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationService from "@/modules/notifications/services/notification.services";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { sseService } from "@/modules/notifications/config/sse.instance";
import { logger } from "@/utils/logs.utils";
import AddressRepository from "@/modules/user/repository/address.repository";
import { sendEmailWithReact } from "@/emails/email.services";
import {
  CancellationApprovedTemplate,
  CancellationRejectedTemplate,
} from "@/emails/templates";
import { APP_ORIGIN } from "@/config/env";

export default class AdminOrderService {
  private readonly cancellationRequestCrud: BaseService<ICancellationRequestDocument>;
  private readonly subscriptionCrud: BaseService<ISubscriptionDocument>;
  private readonly notificationHandler: NotificationHandler;

  constructor(
    private readonly cancellationRequestRepository: CancellationRequestRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly orderRepository: OrderRepository,
    private readonly deliveryTaskRepository: DeliveryTaskRepository,
    private readonly userRepository: UserRepository,
    private readonly addressRepository: AddressRepository,
  ) {
    this.cancellationRequestCrud =
      new BaseService<ICancellationRequestDocument>(
        cancellationRequestRepository,
      );
    this.subscriptionCrud = new BaseService<ISubscriptionDocument>(
      subscriptionRepository,
    );

    // Initialize notification handler
    const notificationRepository = new NotificationRepository();
    const notificationService = new NotificationService(
      notificationRepository,
      sseService,
    );
    this.notificationHandler = new NotificationHandler(notificationService);
  }

  // ============ Refund Calculation ============
  calculateRefund = async (
    subscription: ISubscriptionDocument,
  ): Promise<RefundCalculation> => {
    const totalDays = subscription.daysOccurences;

    // Get all orders for this subscription to count actual delivered/cancelled orders
    const orders = await this.orderRepository.findAllDataInCollection({
      filter: {
        subscriptionId: subscription._id,
      },
      options: {
        select: "orderStatus",
        lean: true,
      },
    });

    // Count only orders that are delivered or cancelled as "used"
    const daysUsed = orders.filter(
      (order: any) =>
        order.orderStatus === OrderStatus.Delivered ||
        order.orderStatus === OrderStatus.Cancelled,
    ).length;

    const daysRemaining = Math.max(0, totalDays - daysUsed);

    // Get total amount from populated saleTransactionId
    const saleTransaction = (subscription as any).saleTransactionId;
    const totalAmount =
      typeof saleTransaction === "object" && saleTransaction !== null
        ? (saleTransaction.amount ?? 0)
        : 0;

    // Calculate amounts
    const cancellationFee = 50000;
    const pricePerDay = totalDays > 0 ? Math.round(totalAmount / totalDays) : 0;
    const amountUsed = pricePerDay * daysUsed;
    const refundAmount = Math.max(
      0,
      pricePerDay * daysRemaining - cancellationFee,
    );

    return {
      totalDays,
      daysUsed,
      daysRemaining,
      totalAmount,
      amountUsed,
      cancellationFee,
      refundAmount,
    };
  };

  // ============ Cancellation Request Methods ============
  createCancellationRequest = async ({
    subscriptionId,
    userId,
    reason,
    reasonDetails,
  }: CreateCancellationRequestParams) => {
    const subscription = await this.subscriptionCrud.findById({
      id: subscriptionId,
      options: {
        populate: {
          path: "saleTransactionId",
          select: "amount paymentId",
        },
        lean: true,
      },
    });

    // Same error for missing and not-owned, so other customers' IDs aren't revealed
    appAssert(
      subscription && subscription.userId.toString() === userId,
      NOT_FOUND,
      "Subscription not found.",
    );
    appAssert(
      subscription.subscriptionStatus === SubscriptionStatus.Active,
      BAD_REQUEST,
      "Cannot cancel a subscription that is not active.",
      AppErrorCode.SUBSCRIPTION_NOT_ACTIVE,
    );

    // Check for existing cancellation requests (any status)
    const existingRequest = await this.cancellationRequestCrud.findOne({
      filter: {
        subscriptionId: new mongoose.Types.ObjectId(subscriptionId),
      },
      options: {
        select: "status",
        lean: true,
      },
    });

    // Provide specific error messages based on existing request status
    if (existingRequest) {
      const statusMessages: Record<CancellationRequestStatus, string> = {
        [CancellationRequestStatus.Pending]:
          "A cancellation request is already pending for this subscription. Please wait for admin approval.",
        [CancellationRequestStatus.Approved]:
          "This subscription has already been cancelled and approved.",
        [CancellationRequestStatus.Rejected]:
          "A previous cancellation request was rejected. Please contact support for assistance.",
        [CancellationRequestStatus.RefundFailed]:
          "A cancellation request exists but the refund failed. Please contact support for assistance.",
      };

      const message =
        statusMessages[existingRequest.status] ||
        "A cancellation request already exists for this subscription.";

      appAssert(
        false,
        BAD_REQUEST,
        message,
        AppErrorCode.CANCELLATION_REQUEST_ALREADY_EXISTS,
      );
    }

    const saleTransaction = subscription.saleTransactionId as any;

    // Calculate refund (now async)
    const refundCalc = await this.calculateRefund(subscription as any);

    const paymentId = saleTransaction?.paymentId;

    appAssert(
      paymentId,
      BAD_REQUEST,
      "Payment information is missing for this subscription. Please contact support.",
    );

    // Wrap create in try-catch to handle MongoDB duplicate key errors
    let cancellationRequest;
    try {
      cancellationRequest = await this.cancellationRequestRepository.create({
        subscriptionId: new mongoose.Types.ObjectId(subscriptionId),
        userId: new mongoose.Types.ObjectId(userId),
        reason: reason as CancellationReason,
        reasonDetails,
        totalDays: refundCalc.totalDays,
        daysUsed: refundCalc.daysUsed,
        daysRemaining: refundCalc.daysRemaining,
        totalAmount: refundCalc.totalAmount,
        amountUsed: refundCalc.amountUsed,
        cancellationFee: refundCalc.cancellationFee,
        refundAmount: refundCalc.refundAmount,
        paymentId,
        status: CancellationRequestStatus.Pending,
      });
    } catch (error: any) {
      // Handle MongoDB duplicate key error
      if (error.code === 11000 || error.name === "MongoServerError") {
        logger.error(
          "Duplicate cancellation request attempted for subscription %s by user %s",
          subscriptionId,
          userId,
        );
        appAssert(
          false,
          BAD_REQUEST,
          "A cancellation request already exists for this subscription. Please refresh the page and try again.",
          AppErrorCode.CANCELLATION_REQUEST_ALREADY_EXISTS,
        );
      }
      // Re-throw other errors
      throw error;
    }

    const user = await this.userRepository.findById({
      id: subscription.userId.toString(),
      options: { select: "email", lean: true },
    });

    // Get user's default address for customer name
    const address = await this.addressRepository.findOne({
      filter: {
        userId: subscription.userId,
        isDefault: true,
      },
      options: { select: "fullName", lean: true },
    });

    if (user) {
      try {
        await this.notificationHandler.createCancellationRequestNotification({
          customerId: subscription.userId.toString(),
          customerName: address?.fullName || user.email,
          customerEmail: user.email,
          notificationId: cancellationRequest._id.toString(),
          subscriptionType: subscription.mealPlanName,
          reason: reasonDetails || reason,
          requestedAt: new Date().toISOString(),
        });
      } catch (notifError) {
        // Log but don't fail if notification fails
        logger.warn(
          "Failed to create cancellation request notification: %s",
          (notifError as Error)?.message ?? notifError,
        );
      }
    }

    return cancellationRequest;
  };

  getCancellationRequests = async ({
    status,
    pageIndex,
    pageSize,
  }: GetCancellationRequestsParams) => {
    const filter: Record<string, unknown> = {};

    if (status) {
      filter.status = status;
    }

    return this.cancellationRequestCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: {
        populate: [
          {
            path: "subscriptionId",
            select: "mealPlanName startDate endDate daysOccurences",
          },
          {
            path: "userId",
            select: "email",
          },
          {
            path: "processedBy",
            select: "email",
          },
        ],
        lean: true,
      },
    });
  };

  getCancellationRequestById = async (requestId: string) => {
    const request = await this.cancellationRequestCrud.findById({
      id: requestId,
      options: {
        populate: [
          {
            path: "subscriptionId",
            select:
              "mealPlanName startDate endDate daysOccurences deliveryDates subscriptionStatus",
          },
          {
            path: "userId",
            select: "email",
          },
          {
            path: "processedBy",
            select: "email",
          },
        ],
      },
    });

    appAssert(request, NOT_FOUND, "Cancellation request not found.");

    return request;
  };

  processCancellationRequest = async ({
    requestId,
    status,
    adminNotes,
    processedBy,
  }: ProcessCancellationRequestParams) => {
    return this.cancellationRequestCrud.withTransaction(async (session) => {
      const request = await this.cancellationRequestCrud.findById({
        id: requestId,
        options: { populate: "subscriptionId" },
      });

      appAssert(request, NOT_FOUND, "Cancellation request not found.");

      appAssert(
        request.status === CancellationRequestStatus.Pending,
        BAD_REQUEST,
        "Cancellation request has already been processed.",
      );

      // Extract subscription ID properly (whether populated or not)
      const subscriptionId =
        typeof request.subscriptionId === "object" && request.subscriptionId._id
          ? request.subscriptionId._id.toString()
          : request.subscriptionId.toString();

      let refundResponse: PaymongoRefundResponse | null = null;

      // Fetch subscription details for email AND to recalculate refund at approval time
      const subscription = await this.subscriptionRepository.findById({
        id: subscriptionId,
        options: {
          populate: { path: "saleTransactionId", select: "amount paymentId" },
          lean: true,
        },
      });

      // --- Live refund recalculation ---
      // Always recompute based on actual orders at the moment of approval/processing
      // so that days consumed while the request was pending are properly accounted for.
      if (status === CancellationRequestStatus.Approved && subscription) {
        const freshCalc = await this.calculateRefund(subscription as any);

        // Patch the in-memory request object so all downstream code uses fresh values
        request.daysUsed = freshCalc.daysUsed;
        request.daysRemaining = freshCalc.daysRemaining;
        request.amountUsed = freshCalc.amountUsed;
        request.refundAmount = freshCalc.refundAmount;

        // Persist the recalculated values to the DB before issuing the refund
        await this.cancellationRequestRepository.updateById({
          id: requestId,
          update: {
            daysUsed: freshCalc.daysUsed,
            daysRemaining: freshCalc.daysRemaining,
            amountUsed: freshCalc.amountUsed,
            refundAmount: freshCalc.refundAmount,
          },
          options: { session, lean: true },
        });
      }

      // Fetch user details for email
      const user = await this.userRepository.findById({
        id: request.userId.toString(),
        options: { select: "email", lean: true },
      });

      // Get user's default address for customer name
      const address = await this.addressRepository.findOne({
        filter: {
          userId: request.userId,
          isDefault: true,
        },
        options: { select: "fullName", lean: true },
      });

      const customerName =
        address?.fullName || user?.email?.split("@")[0] || "Customer";

      if (
        status === CancellationRequestStatus.Approved &&
        request.refundAmount > 0
      ) {
        // Process refund via Paymongo - if this fails, we should NOT proceed
        try {
          refundResponse = await createPaymongoRefundService({
            paymentId: request.paymentId,
            amount: request.refundAmount,
            reason: "requested_by_customer",
            notes: `Cancellation request approved. Days remaining: ${request.daysRemaining}`,
            metadata: {
              cancellationRequestId: requestId,
              subscriptionId,
            },
          });
        } catch (error) {
          // Mark request as refund_failed so admin can retry later
          await this.cancellationRequestRepository.updateById({
            id: requestId,
            update: {
              status: CancellationRequestStatus.RefundFailed,
              processedAt: new Date(),
              processedBy: processedBy
                ? new mongoose.Types.ObjectId(processedBy)
                : null,
              adminNotes: adminNotes
                ? `${adminNotes}\n\nRefund Error: ${(error as Error)?.message}`
                : `Refund Error: ${(error as Error)?.message}`,
            },
            options: { session, lean: true },
          });

          logger.error(
            "Refund processing failed for request %s: %s",
            requestId,
            (error as Error)?.message ?? error,
          );

          // Throw to roll back the transaction and notify the caller
          appAssert(
            false,
            BAD_REQUEST,
            `Refund processing failed: ${(error as Error)?.message}. Request marked as refund_failed for retry.`,
            AppErrorCode.REFUND_FAILED,
          );
        }

        // Only proceed with cancellation if refund succeeded
        await this.subscriptionRepository.updateById({
          id: subscriptionId,
          update: { subscriptionStatus: SubscriptionStatus.Cancelled },
          options: { session },
        });

        await this.orderRepository.updateMany({
          filter: {
            subscriptionId: new mongoose.Types.ObjectId(subscriptionId),
            orderStatus: OrderStatus.Scheduled,
          },
          update: {
            orderStatus: OrderStatus.Cancelled,
          },
          options: { session },
        });

        // Send cancellation approved email (non-blocking)
        if (user?.email && subscription) {
          try {
            await sendEmailWithReact({
              to: user.email,
              subject: "Your Cancellation Request Has Been Approved",
              react: CancellationApprovedTemplate({
                customerName,
                subscriptionType: subscription.mealPlanName,
                refundAmount: request.refundAmount,
                refundDays: request.daysRemaining,
                endDate: subscription.endDate.toISOString().split("T")[0],
              }),
            });
          } catch (emailError) {
            logger.warn(
              "Failed to send cancellation approved email: %s",
              (emailError as Error)?.message ?? emailError,
            );
          }
        }
      }

      // Handle approval with zero refund (no payment to refund)
      if (
        status === CancellationRequestStatus.Approved &&
        request.refundAmount === 0
      ) {
        await this.subscriptionRepository.updateById({
          id: subscriptionId,
          update: { subscriptionStatus: SubscriptionStatus.Cancelled },
          options: { session },
        });

        await this.orderRepository.updateMany({
          filter: {
            subscriptionId: new mongoose.Types.ObjectId(subscriptionId),
            orderStatus: OrderStatus.Scheduled,
          },
          update: {
            orderStatus: OrderStatus.Cancelled,
          },
          options: { session },
        });

        // Send cancellation approved email (non-blocking)
        if (user?.email && subscription) {
          try {
            await sendEmailWithReact({
              to: user.email,
              subject: "Your Cancellation Request Has Been Approved",
              react: CancellationApprovedTemplate({
                customerName,
                subscriptionType: subscription.mealPlanName,
                refundAmount: 0,
                refundDays: request.daysRemaining,
                endDate: subscription.endDate.toISOString().split("T")[0],
              }),
            });
          } catch (emailError) {
            logger.warn(
              "Failed to send cancellation approved email: %s",
              (emailError as Error)?.message ?? emailError,
            );
          }
        }
      }

      // Send cancellation rejected email
      if (
        status === CancellationRequestStatus.Rejected &&
        user?.email &&
        subscription
      ) {
        try {
          await sendEmailWithReact({
            to: user.email,
            subject: "Update on Your Cancellation Request",
            react: CancellationRejectedTemplate({
              customerName,
              subscriptionType: subscription.mealPlanName,
              reason:
                adminNotes ||
                "Your request did not meet the cancellation criteria.",
              contactUrl: `${APP_ORIGIN}/contact`,
            }),
          });
        } catch (emailError) {
          logger.warn(
            "Failed to send cancellation rejected email: %s",
            (emailError as Error)?.message ?? emailError,
          );
        }
      }

      const updatedRequest =
        await this.cancellationRequestRepository.updateById({
          id: requestId,
          update: {
            status: status as CancellationRequestStatus,
            processedAt: new Date(),
            processedBy: processedBy
              ? new mongoose.Types.ObjectId(processedBy)
              : null,
            adminNotes,
            refundId: refundResponse?.data?.id || null,
          },
          options: { session, lean: true },
        });

      return updatedRequest;
    });
  };

  // ============ Delivered Orders Methods ============
  getDeliveredOrders = async ({
    deliveryArea,
    deliveryWindow,
    startDate,
    endDate,
    pageIndex,
    pageSize,
  }: {
    deliveryArea?: string;
    deliveryWindow?: string;
    startDate?: string;
    endDate?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    const filter: Record<string, unknown> = {
      taskStatus: DeliveryTaskStatus.Completed,
    };

    if (deliveryArea) filter.deliveryArea = deliveryArea;
    if (deliveryWindow) filter.deliveryWindow = deliveryWindow;

    if (startDate || endDate) {
      filter.completedAt = {};
      if (startDate) {
        (filter.completedAt as any).$gte = new Date(startDate);
      }
      if (endDate) {
        (filter.completedAt as any).$lte = new Date(endDate);
      }
    }

    return this.deliveryTaskRepository.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { completedAt: -1 },
      options: {
        populate: [
          {
            path: "addressId",
            select: "line1 line2 city state postalCode fullName phone",
          },
          {
            path: "assignedRiderId",
            select: "riderName phoneNumber",
          },
          {
            path: "userId",
            select: "email",
          },
        ],
        lean: true,
      },
    });
  };

  getDeliveredOrderById = async (taskId: string) => {
    const task = await this.deliveryTaskRepository.findById({
      id: taskId,
      options: {
        populate: [
          {
            path: "orderIds",
            select:
              "mealPlanName deliveryDate orderStatus amount numberOfMeals calories",
          },
          {
            path: "addressId",
            select: "line1 line2 city state postalCode fullName phone email",
          },
          {
            path: "userId",
            select: "email",
          },
        ],
      },
    });

    appAssert(task, NOT_FOUND, "Delivery task not found.");

    return task;
  };

  // ============ On-Hold Orders Methods ============
  getOnHoldOrders = async ({
    deliveryArea,
    deliveryWindow,
    pageIndex,
    pageSize,
  }: {
    deliveryArea?: string;
    deliveryWindow?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    const filter: Record<string, unknown> = {
      taskStatus: DeliveryTaskStatus.OnHold,
      "orderIds.0": { $exists: true }, // Only tasks that still have orders
    };

    if (deliveryArea) filter.deliveryArea = deliveryArea;
    if (deliveryWindow) filter.deliveryWindow = deliveryWindow;

    return this.deliveryTaskRepository.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: {
        populate: [
          {
            path: "orderIds",
            select:
              "mealPlanName deliveryDate orderStatus amount holdAttempts originalDeliveryDate",
          },
          {
            path: "addressId",
            select: "line1 line2 city state postalCode fullName phone",
          },
          {
            path: "assignedRiderId",
            select: "riderName phoneNumber",
          },
          {
            path: "userId",
            select: "email",
          },
        ],
        lean: true,
      },
    });
  };

  cancelOnHoldTask = async ({
    taskId,
    adminNotes,
    processedBy,
  }: {
    taskId: string;
    adminNotes?: string;
    processedBy: string;
  }) => {
    return this.subscriptionCrud.withTransaction(async (session) => {
      const task = await this.deliveryTaskRepository.findById({
        id: taskId,
        options: {
          populate: [
            {
              path: "orderIds",
              select: "subscriptionId orderStatus holdAttempts",
            },
          ],
        },
      });

      appAssert(task, NOT_FOUND, "Delivery task not found.");
      appAssert(
        task.taskStatus === DeliveryTaskStatus.OnHold,
        BAD_REQUEST,
        "Only on-hold tasks can be cancelled via this endpoint.",
      );

      // Cancel the delivery task
      await this.deliveryTaskRepository.updateOne({
        filter: { _id: task._id },
        update: {
          $set: {
            taskStatus: DeliveryTaskStatus.Cancelled,
            notes: adminNotes
              ? `${task.notes ? task.notes + "\n" : ""}Admin cancellation: ${adminNotes}`
              : task.notes,
          },
        },
        options: { session },
      });

      // Cancel all orders in the task
      const orderIds = task.orderIds.map((o: any) => o._id || o);
      await this.orderRepository.updateMany({
        filter: { _id: { $in: orderIds } },
        update: { $set: { orderStatus: OrderStatus.Cancelled } },
        options: { session },
      });

      // Collect unique subscription IDs to cancel
      const subscriptionIds = [
        ...new Set(
          task.orderIds
            .map((o: any) => o.subscriptionId?.toString())
            .filter(Boolean),
        ),
      ];

      for (const subId of subscriptionIds) {
        // Cancel the subscription
        await this.subscriptionRepository.updateById({
          id: subId,
          update: { subscriptionStatus: SubscriptionStatus.Cancelled },
          options: { session },
        });

        // Cancel all remaining scheduled orders for the subscription
        await this.orderRepository.updateMany({
          filter: {
            subscriptionId: new mongoose.Types.ObjectId(subId),
            orderStatus: OrderStatus.Scheduled,
          },
          update: { $set: { orderStatus: OrderStatus.Cancelled } },
          options: { session },
        });
      }

      // Get user for notification
      const user = await this.userRepository.findById({
        id: task.userId.toString(),
        options: { select: "email", lean: true },
      });

      const address = await this.addressRepository.findOne({
        filter: { userId: task.userId, isDefault: true },
        options: { select: "fullName", lean: true },
      });

      const customerName =
        address?.fullName || user?.email?.split("@")[0] || "Customer";

      // Send notification email
      if (user?.email) {
        try {
          await sendEmailWithReact({
            to: user.email,
            subject: "Your Order & Subscription Has Been Cancelled",
            react: CancellationApprovedTemplate({
              customerName,
              subscriptionType: task.mealPlanName || "Meal Plan",
              refundAmount: 0,
              refundDays: 0,
              endDate: new Date().toISOString().split("T")[0],
            }),
          });
        } catch (emailError) {
          logger.warn(
            "Failed to send on-hold cancellation email: %s",
            (emailError as Error)?.message ?? emailError,
          );
        }
      }

      return {
        message:
          "On-hold task and associated subscriptions cancelled successfully.",
        cancelledSubscriptions: subscriptionIds.length,
        cancelledOrders: orderIds.length,
      };
    });
  };

  getOnHoldOrderById = async (taskId: string) => {
    const task = await this.deliveryTaskRepository.findById({
      id: taskId,
      options: {
        populate: [
          {
            path: "orderIds",
            select:
              "mealPlanName deliveryDate orderStatus amount numberOfMeals calories holdAttempts originalDeliveryDate",
          },
          {
            path: "addressId",
            select: "line1 line2 city state postalCode fullName phone email",
          },
          {
            path: "userId",
            select: "email",
          },
        ],
      },
    });

    appAssert(task, NOT_FOUND, "Delivery task not found.");

    return task;
  };

  // ============ Bulk Order Status Methods ============
  bulkUpdateOrderStatus = async (
    orderIds: string[],
    orderStatus: OrderStatus.InKitchen | OrderStatus.Prepared,
  ) => {
    const allowedTransitions: Record<string, string[]> = {
      [OrderStatus.InKitchen]: [OrderStatus.Scheduled],
      [OrderStatus.Prepared]: [OrderStatus.InKitchen],
    };

    const requiredStatuses = allowedTransitions[orderStatus];

    const orders = await this.orderRepository.findAllDataInCollection({
      filter: { _id: { $in: orderIds } },
      options: { select: "orderStatus", lean: true },
    });

    appAssert(
      orders.length === orderIds.length,
      NOT_FOUND,
      "Some orders were not found",
    );

    for (const order of orders) {
      appAssert(
        requiredStatuses.includes(order.orderStatus),
        BAD_REQUEST,
        `Order must be in ${requiredStatuses.join(" or ")} status to transition to ${orderStatus}`,
      );
    }

    await this.orderRepository.updateMany({
      filter: { _id: { $in: orderIds } },
      update: { orderStatus },
    });

    const updatedOrders = await this.orderRepository.findAllDataInCollection({
      filter: { _id: { $in: orderIds } },
      options: { lean: true },
    });

    return updatedOrders;
  };

  bulkUpdateOrderStatusByFilter = async ({
    kitchenDate,
    deliveryArea,
    deliveryWindow,
    customerNotes,
    orderStatus,
  }: {
    kitchenDate: string;
    deliveryArea?: string;
    deliveryWindow?: string;
    customerNotes?: "with_notes" | "without_notes";
    orderStatus: OrderStatus.InKitchen | OrderStatus.Prepared;
  }) => {
    const allowedTransitions: Record<string, string[]> = {
      [OrderStatus.InKitchen]: [OrderStatus.Scheduled],
      [OrderStatus.Prepared]: [OrderStatus.InKitchen],
    };

    const requiredStatuses = allowedTransitions[orderStatus];

    const filter: Record<string, any> = {
      kitchenDate: parseEncodedQueryDateToISO(kitchenDate),
      orderStatus: { $in: requiredStatuses },
    };

    if (deliveryArea) {
      filter.deliveryArea = deliveryArea;
    }

    if (deliveryWindow) {
      filter.deliveryWindow = deliveryWindow;
    }

    if (customerNotes === "with_notes") {
      filter.customerNotes = { $nin: [null, ""] };
    } else if (customerNotes === "without_notes") {
      filter.customerNotes = { $in: [null, ""] };
    }

    const matchingOrders = await this.orderRepository.findAllDataInCollection({
      filter,
      options: { select: "_id", lean: true },
    });

    appAssert(
      matchingOrders.length > 0,
      NOT_FOUND,
      "No matching orders found for the selected filters",
    );

    const orderIds = matchingOrders.map((order) => order._id);

    await this.orderRepository.updateMany({
      filter: { _id: { $in: orderIds } },
      update: { orderStatus },
    });

    const updatedOrders = await this.orderRepository.findAllDataInCollection({
      filter: { _id: { $in: orderIds } },
      options: { lean: true },
    });

    return updatedOrders;
  };
}
