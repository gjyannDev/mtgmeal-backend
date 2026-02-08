"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const cancellation_request_types_1 = require("../types/cancellation-request.types");
const orders_types_1 = require("../types/orders.types");
const delivery_task_types_1 = require("../../../modules/delivery/types/delivery-task.types");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const payment_services_1 = require("../../../modules/payments/services/payment.services");
const notification_handler_1 = __importDefault(require("../../../modules/notifications/services/handlers/notification.handler"));
const notification_services_1 = __importDefault(require("../../../modules/notifications/services/notification.services"));
const notification_repository_1 = __importDefault(require("../../../modules/notifications/repository/notification.repository"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const logs_utils_1 = require("../../../utils/logs.utils");
const email_services_1 = require("../../../emails/email.services");
const templates_1 = require("../../../emails/templates");
const env_1 = require("../../../config/env");
class AdminOrderService {
    constructor(cancellationRequestRepository, subscriptionRepository, orderRepository, deliveryTaskRepository, userRepository, addressRepository) {
        this.cancellationRequestRepository = cancellationRequestRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.orderRepository = orderRepository;
        this.deliveryTaskRepository = deliveryTaskRepository;
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        // ============ Refund Calculation ============
        this.calculateRefund = async (subscription) => {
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
            const daysUsed = orders.filter((order) => order.orderStatus === orders_types_1.OrderStatus.Delivered ||
                order.orderStatus === orders_types_1.OrderStatus.Cancelled).length;
            const daysRemaining = Math.max(0, totalDays - daysUsed);
            // Get total amount from populated saleTransactionId
            const saleTransaction = subscription.saleTransactionId;
            const totalAmount = typeof saleTransaction === "object" && saleTransaction !== null
                ? (saleTransaction.amount ?? 0)
                : 0;
            // Calculate amounts
            const pricePerDay = totalDays > 0 ? Math.round(totalAmount / totalDays) : 0;
            const amountUsed = pricePerDay * daysUsed;
            const refundAmount = Math.max(0, pricePerDay * daysRemaining);
            return {
                totalDays,
                daysUsed,
                daysRemaining,
                totalAmount,
                amountUsed,
                refundAmount,
            };
        };
        // ============ Cancellation Request Methods ============
        this.createCancellationRequest = async ({ subscriptionId, userId, reason, reasonDetails, }) => {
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
            (0, appAssert_utils_1.default)(subscription, httpStatusCode_1.NOT_FOUND, "Subscription not found.");
            (0, appAssert_utils_1.default)(subscription.subscriptionStatus === orders_types_1.SubscriptionStatus.Active, httpStatusCode_1.BAD_REQUEST, "Cannot cancel a subscription that is not active.", "SUBSCRIPTION_NOT_ACTIVE" /* AppErrorCode.SUBSCRIPTION_NOT_ACTIVE */);
            const existingRequest = await this.cancellationRequestCrud.findOne({
                filter: {
                    subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                    status: cancellation_request_types_1.CancellationRequestStatus.Pending,
                },
            });
            (0, appAssert_utils_1.default)(!existingRequest, httpStatusCode_1.BAD_REQUEST, "A cancellation request is already pending for this subscription.", "CANCELLATION_REQUEST_ALREADY_EXISTS" /* AppErrorCode.CANCELLATION_REQUEST_ALREADY_EXISTS */);
            const saleTransaction = subscription.saleTransactionId;
            console.log("DEBUG - Subscription saleTransactionId:", saleTransaction);
            console.log("DEBUG - saleTransaction amount:", typeof saleTransaction === "object"
                ? saleTransaction?.amount
                : "not populated");
            // Calculate refund (now async)
            const refundCalc = await this.calculateRefund(subscription);
            console.log("DEBUG - Refund calculation result:", refundCalc);
            const paymentId = saleTransaction?.paymentId;
            (0, appAssert_utils_1.default)(paymentId, httpStatusCode_1.BAD_REQUEST, "paymentId is missing");
            const cancellationRequest = await this.cancellationRequestRepository.create({
                subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                userId: new mongoose_1.default.Types.ObjectId(userId),
                reason: reason,
                reasonDetails,
                totalDays: refundCalc.totalDays,
                daysUsed: refundCalc.daysUsed,
                daysRemaining: refundCalc.daysRemaining,
                totalAmount: refundCalc.totalAmount,
                amountUsed: refundCalc.amountUsed,
                refundAmount: refundCalc.refundAmount,
                paymentId,
                status: cancellation_request_types_1.CancellationRequestStatus.Pending,
            });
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
                        subscriptionId: subscriptionId,
                        subscriptionType: subscription.mealPlanName,
                        reason: reasonDetails || reason,
                        requestedAt: new Date().toISOString(),
                    });
                }
                catch (notifError) {
                    // Log but don't fail if notification fails
                    logs_utils_1.logger.warn("Failed to create cancellation request notification: %s", notifError?.message ?? notifError);
                }
            }
            return cancellationRequest;
        };
        this.getCancellationRequests = async ({ status, pageIndex, pageSize, }) => {
            const filter = {};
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
        this.getCancellationRequestById = async (requestId) => {
            const request = await this.cancellationRequestCrud.findById({
                id: requestId,
                options: {
                    populate: [
                        {
                            path: "subscriptionId",
                            select: "mealPlanName startDate endDate daysOccurences deliveryDates subscriptionStatus",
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
            (0, appAssert_utils_1.default)(request, httpStatusCode_1.NOT_FOUND, "Cancellation request not found.");
            return request;
        };
        this.processCancellationRequest = async ({ requestId, status, adminNotes, processedBy, }) => {
            return this.cancellationRequestCrud.withTransaction(async (session) => {
                const request = await this.cancellationRequestCrud.findById({
                    id: requestId,
                    options: { populate: "subscriptionId" },
                });
                (0, appAssert_utils_1.default)(request, httpStatusCode_1.NOT_FOUND, "Cancellation request not found.");
                (0, appAssert_utils_1.default)(request.status === cancellation_request_types_1.CancellationRequestStatus.Pending, httpStatusCode_1.BAD_REQUEST, "Cancellation request has already been processed.");
                // Extract subscription ID properly (whether populated or not)
                const subscriptionId = typeof request.subscriptionId === "object" && request.subscriptionId._id
                    ? request.subscriptionId._id.toString()
                    : request.subscriptionId.toString();
                let refundResponse = null;
                // Fetch subscription details for email
                const subscription = await this.subscriptionRepository.findById({
                    id: subscriptionId,
                    options: {
                        select: "mealPlanName startDate endDate",
                        lean: true,
                    },
                });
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
                const customerName = address?.fullName || user?.email?.split("@")[0] || "Customer";
                if (status === cancellation_request_types_1.CancellationRequestStatus.Approved &&
                    request.refundAmount > 0) {
                    // Process refund via Paymongo - if this fails, we should NOT proceed
                    try {
                        refundResponse = await (0, payment_services_1.createPaymongoRefundService)({
                            paymentId: request.paymentId,
                            amount: request.refundAmount,
                            reason: "requested_by_customer",
                            notes: `Cancellation request approved. Days remaining: ${request.daysRemaining}`,
                            metadata: {
                                cancellationRequestId: requestId,
                                subscriptionId,
                            },
                        });
                    }
                    catch (error) {
                        // Mark request as refund_failed so admin can retry later
                        await this.cancellationRequestRepository.updateById({
                            id: requestId,
                            update: {
                                status: cancellation_request_types_1.CancellationRequestStatus.RefundFailed,
                                processedAt: new Date(),
                                processedBy: new mongoose_1.default.Types.ObjectId(processedBy),
                                adminNotes: adminNotes
                                    ? `${adminNotes}\n\nRefund Error: ${error?.message}`
                                    : `Refund Error: ${error?.message}`,
                            },
                            options: { session, lean: true },
                        });
                        logs_utils_1.logger.error("Refund processing failed for request %s: %s", requestId, error?.message ?? error);
                        // Throw to roll back the transaction and notify the caller
                        (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, `Refund processing failed: ${error?.message}. Request marked as refund_failed for retry.`, "REFUND_FAILED" /* AppErrorCode.REFUND_FAILED */);
                    }
                    // Only proceed with cancellation if refund succeeded
                    await this.subscriptionRepository.updateById({
                        id: subscriptionId,
                        update: { subscriptionStatus: orders_types_1.SubscriptionStatus.Cancelled },
                        options: { session },
                    });
                    await this.orderRepository.updateMany({
                        filter: {
                            subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                            orderStatus: orders_types_1.OrderStatus.Scheduled,
                        },
                        update: {
                            orderStatus: orders_types_1.OrderStatus.Cancelled,
                        },
                        options: { session },
                    });
                    // Send cancellation approved email (non-blocking)
                    if (user?.email && subscription) {
                        try {
                            await (0, email_services_1.sendEmailWithReact)({
                                to: user.email,
                                subject: "Your Cancellation Request Has Been Approved",
                                react: (0, templates_1.CancellationApprovedTemplate)({
                                    customerName,
                                    subscriptionType: subscription.mealPlanName,
                                    refundAmount: request.refundAmount,
                                    refundDays: request.daysRemaining,
                                    endDate: subscription.endDate.toISOString().split("T")[0],
                                }),
                            });
                        }
                        catch (emailError) {
                            logs_utils_1.logger.warn("Failed to send cancellation approved email: %s", emailError?.message ?? emailError);
                        }
                    }
                }
                // Handle approval with zero refund (no payment to refund)
                if (status === cancellation_request_types_1.CancellationRequestStatus.Approved &&
                    request.refundAmount === 0) {
                    await this.subscriptionRepository.updateById({
                        id: subscriptionId,
                        update: { subscriptionStatus: orders_types_1.SubscriptionStatus.Cancelled },
                        options: { session },
                    });
                    await this.orderRepository.updateMany({
                        filter: {
                            subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                            orderStatus: orders_types_1.OrderStatus.Scheduled,
                        },
                        update: {
                            orderStatus: orders_types_1.OrderStatus.Cancelled,
                        },
                        options: { session },
                    });
                    // Send cancellation approved email (non-blocking)
                    if (user?.email && subscription) {
                        try {
                            await (0, email_services_1.sendEmailWithReact)({
                                to: user.email,
                                subject: "Your Cancellation Request Has Been Approved",
                                react: (0, templates_1.CancellationApprovedTemplate)({
                                    customerName,
                                    subscriptionType: subscription.mealPlanName,
                                    refundAmount: 0,
                                    refundDays: request.daysRemaining,
                                    endDate: subscription.endDate.toISOString().split("T")[0],
                                }),
                            });
                        }
                        catch (emailError) {
                            logs_utils_1.logger.warn("Failed to send cancellation approved email: %s", emailError?.message ?? emailError);
                        }
                    }
                }
                // Send cancellation rejected email
                if (status === cancellation_request_types_1.CancellationRequestStatus.Rejected &&
                    user?.email &&
                    subscription) {
                    try {
                        await (0, email_services_1.sendEmailWithReact)({
                            to: user.email,
                            subject: "Update on Your Cancellation Request",
                            react: (0, templates_1.CancellationRejectedTemplate)({
                                customerName,
                                subscriptionType: subscription.mealPlanName,
                                reason: adminNotes ||
                                    "Your request did not meet the cancellation criteria.",
                                contactUrl: `${env_1.APP_ORIGIN}/contact`,
                            }),
                        });
                    }
                    catch (emailError) {
                        logs_utils_1.logger.warn("Failed to send cancellation rejected email: %s", emailError?.message ?? emailError);
                    }
                }
                const updatedRequest = await this.cancellationRequestRepository.updateById({
                    id: requestId,
                    update: {
                        status: status,
                        processedAt: new Date(),
                        processedBy: new mongoose_1.default.Types.ObjectId(processedBy),
                        adminNotes,
                        refundId: refundResponse?.data?.id || null,
                    },
                    options: { session, lean: true },
                });
                return updatedRequest;
            });
        };
        // ============ Delivered Orders Methods ============
        this.getDeliveredOrders = async ({ deliveryArea, deliveryWindow, startDate, endDate, pageIndex, pageSize, }) => {
            const filter = {
                taskStatus: delivery_task_types_1.DeliveryTaskStatus.Completed,
            };
            if (deliveryArea)
                filter.deliveryArea = deliveryArea;
            if (deliveryWindow)
                filter.deliveryWindow = deliveryWindow;
            if (startDate || endDate) {
                filter.completedAt = {};
                if (startDate) {
                    filter.completedAt.$gte = new Date(startDate);
                }
                if (endDate) {
                    filter.completedAt.$lte = new Date(endDate);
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
        this.getDeliveredOrderById = async (taskId) => {
            const task = await this.deliveryTaskRepository.findById({
                id: taskId,
                options: {
                    populate: [
                        {
                            path: "orderIds",
                            select: "mealPlanName deliveryDate orderStatus amount numberOfMeals calories",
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
            (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found.");
            return task;
        };
        this.cancellationRequestCrud =
            new BaseService_1.default(cancellationRequestRepository);
        this.subscriptionCrud = new BaseService_1.default(subscriptionRepository);
        // Initialize notification handler
        const notificationRepository = new notification_repository_1.default();
        const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
        this.notificationHandler = new notification_handler_1.default(notificationService);
    }
}
exports.default = AdminOrderService;
