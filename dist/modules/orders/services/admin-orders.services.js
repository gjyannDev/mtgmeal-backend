"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const cancellation_request_types_1 = require("../types/cancellation-request.types");
const orders_types_1 = require("../types/orders.types");
const date_orders_utils_1 = require("../utils/date.orders.utils");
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
            const cancellationFee = 50000;
            const pricePerDay = totalDays > 0 ? Math.round(totalAmount / totalDays) : 0;
            const amountUsed = pricePerDay * daysUsed;
            const refundAmount = Math.max(0, pricePerDay * daysRemaining - cancellationFee);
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
            // Same error for missing and not-owned, so other customers' IDs aren't revealed
            (0, appAssert_utils_1.default)(subscription && subscription.userId.toString() === userId, httpStatusCode_1.NOT_FOUND, "Subscription not found.");
            (0, appAssert_utils_1.default)(subscription.subscriptionStatus === orders_types_1.SubscriptionStatus.Active, httpStatusCode_1.BAD_REQUEST, "Cannot cancel a subscription that is not active.", "SUBSCRIPTION_NOT_ACTIVE" /* AppErrorCode.SUBSCRIPTION_NOT_ACTIVE */);
            // Check for existing cancellation requests (any status)
            const existingRequest = await this.cancellationRequestCrud.findOne({
                filter: {
                    subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                },
                options: {
                    select: "status",
                    lean: true,
                },
            });
            // Provide specific error messages based on existing request status
            if (existingRequest) {
                const statusMessages = {
                    [cancellation_request_types_1.CancellationRequestStatus.Pending]: "A cancellation request is already pending for this subscription. Please wait for admin approval.",
                    [cancellation_request_types_1.CancellationRequestStatus.Approved]: "This subscription has already been cancelled and approved.",
                    [cancellation_request_types_1.CancellationRequestStatus.Rejected]: "A previous cancellation request was rejected. Please contact support for assistance.",
                    [cancellation_request_types_1.CancellationRequestStatus.RefundFailed]: "A cancellation request exists but the refund failed. Please contact support for assistance.",
                };
                const message = statusMessages[existingRequest.status] ||
                    "A cancellation request already exists for this subscription.";
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, message, "CANCELLATION_REQUEST_ALREADY_EXISTS" /* AppErrorCode.CANCELLATION_REQUEST_ALREADY_EXISTS */);
            }
            const saleTransaction = subscription.saleTransactionId;
            // Calculate refund (now async)
            const refundCalc = await this.calculateRefund(subscription);
            const paymentId = saleTransaction?.paymentId;
            (0, appAssert_utils_1.default)(paymentId, httpStatusCode_1.BAD_REQUEST, "Payment information is missing for this subscription. Please contact support.");
            // Wrap create in try-catch to handle MongoDB duplicate key errors
            let cancellationRequest;
            try {
                cancellationRequest = await this.cancellationRequestRepository.create({
                    subscriptionId: new mongoose_1.default.Types.ObjectId(subscriptionId),
                    userId: new mongoose_1.default.Types.ObjectId(userId),
                    reason: reason,
                    reasonDetails,
                    totalDays: refundCalc.totalDays,
                    daysUsed: refundCalc.daysUsed,
                    daysRemaining: refundCalc.daysRemaining,
                    totalAmount: refundCalc.totalAmount,
                    amountUsed: refundCalc.amountUsed,
                    cancellationFee: refundCalc.cancellationFee,
                    refundAmount: refundCalc.refundAmount,
                    paymentId,
                    status: cancellation_request_types_1.CancellationRequestStatus.Pending,
                });
            }
            catch (error) {
                // Handle MongoDB duplicate key error
                if (error.code === 11000 || error.name === "MongoServerError") {
                    logs_utils_1.logger.error("Duplicate cancellation request attempted for subscription %s by user %s", subscriptionId, userId);
                    (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, "A cancellation request already exists for this subscription. Please refresh the page and try again.", "CANCELLATION_REQUEST_ALREADY_EXISTS" /* AppErrorCode.CANCELLATION_REQUEST_ALREADY_EXISTS */);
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
                if (status === cancellation_request_types_1.CancellationRequestStatus.Approved && subscription) {
                    const freshCalc = await this.calculateRefund(subscription);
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
                                processedBy: processedBy
                                    ? new mongoose_1.default.Types.ObjectId(processedBy)
                                    : null,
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
                        processedBy: processedBy
                            ? new mongoose_1.default.Types.ObjectId(processedBy)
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
        // ============ On-Hold Orders Methods ============
        this.getOnHoldOrders = async ({ deliveryArea, deliveryWindow, pageIndex, pageSize, }) => {
            const filter = {
                taskStatus: delivery_task_types_1.DeliveryTaskStatus.OnHold,
                "orderIds.0": { $exists: true }, // Only tasks that still have orders
            };
            if (deliveryArea)
                filter.deliveryArea = deliveryArea;
            if (deliveryWindow)
                filter.deliveryWindow = deliveryWindow;
            return this.deliveryTaskRepository.findPaginatedData({
                filter,
                pageIndex,
                pageSize,
                sort: { createdAt: -1 },
                options: {
                    populate: [
                        {
                            path: "orderIds",
                            select: "mealPlanName deliveryDate orderStatus amount holdAttempts originalDeliveryDate",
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
        this.cancelOnHoldTask = async ({ taskId, adminNotes, processedBy, }) => {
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
                (0, appAssert_utils_1.default)(task, httpStatusCode_1.NOT_FOUND, "Delivery task not found.");
                (0, appAssert_utils_1.default)(task.taskStatus === delivery_task_types_1.DeliveryTaskStatus.OnHold, httpStatusCode_1.BAD_REQUEST, "Only on-hold tasks can be cancelled via this endpoint.");
                // Cancel the delivery task
                await this.deliveryTaskRepository.updateOne({
                    filter: { _id: task._id },
                    update: {
                        $set: {
                            taskStatus: delivery_task_types_1.DeliveryTaskStatus.Cancelled,
                            notes: adminNotes
                                ? `${task.notes ? task.notes + "\n" : ""}Admin cancellation: ${adminNotes}`
                                : task.notes,
                        },
                    },
                    options: { session },
                });
                // Cancel all orders in the task
                const orderIds = task.orderIds.map((o) => o._id || o);
                await this.orderRepository.updateMany({
                    filter: { _id: { $in: orderIds } },
                    update: { $set: { orderStatus: orders_types_1.OrderStatus.Cancelled } },
                    options: { session },
                });
                // Collect unique subscription IDs to cancel
                const subscriptionIds = [
                    ...new Set(task.orderIds
                        .map((o) => o.subscriptionId?.toString())
                        .filter(Boolean)),
                ];
                for (const subId of subscriptionIds) {
                    // Cancel the subscription
                    await this.subscriptionRepository.updateById({
                        id: subId,
                        update: { subscriptionStatus: orders_types_1.SubscriptionStatus.Cancelled },
                        options: { session },
                    });
                    // Cancel all remaining scheduled orders for the subscription
                    await this.orderRepository.updateMany({
                        filter: {
                            subscriptionId: new mongoose_1.default.Types.ObjectId(subId),
                            orderStatus: orders_types_1.OrderStatus.Scheduled,
                        },
                        update: { $set: { orderStatus: orders_types_1.OrderStatus.Cancelled } },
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
                const customerName = address?.fullName || user?.email?.split("@")[0] || "Customer";
                // Send notification email
                if (user?.email) {
                    try {
                        await (0, email_services_1.sendEmailWithReact)({
                            to: user.email,
                            subject: "Your Order & Subscription Has Been Cancelled",
                            react: (0, templates_1.CancellationApprovedTemplate)({
                                customerName,
                                subscriptionType: task.mealPlanName || "Meal Plan",
                                refundAmount: 0,
                                refundDays: 0,
                                endDate: new Date().toISOString().split("T")[0],
                            }),
                        });
                    }
                    catch (emailError) {
                        logs_utils_1.logger.warn("Failed to send on-hold cancellation email: %s", emailError?.message ?? emailError);
                    }
                }
                return {
                    message: "On-hold task and associated subscriptions cancelled successfully.",
                    cancelledSubscriptions: subscriptionIds.length,
                    cancelledOrders: orderIds.length,
                };
            });
        };
        this.getOnHoldOrderById = async (taskId) => {
            const task = await this.deliveryTaskRepository.findById({
                id: taskId,
                options: {
                    populate: [
                        {
                            path: "orderIds",
                            select: "mealPlanName deliveryDate orderStatus amount numberOfMeals calories holdAttempts originalDeliveryDate",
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
        // ============ Bulk Order Status Methods ============
        this.bulkUpdateOrderStatus = async (orderIds, orderStatus) => {
            const allowedTransitions = {
                [orders_types_1.OrderStatus.InKitchen]: [orders_types_1.OrderStatus.Scheduled],
                [orders_types_1.OrderStatus.Prepared]: [orders_types_1.OrderStatus.InKitchen],
            };
            const requiredStatuses = allowedTransitions[orderStatus];
            const orders = await this.orderRepository.findAllDataInCollection({
                filter: { _id: { $in: orderIds } },
                options: { select: "orderStatus", lean: true },
            });
            (0, appAssert_utils_1.default)(orders.length === orderIds.length, httpStatusCode_1.NOT_FOUND, "Some orders were not found");
            for (const order of orders) {
                (0, appAssert_utils_1.default)(requiredStatuses.includes(order.orderStatus), httpStatusCode_1.BAD_REQUEST, `Order must be in ${requiredStatuses.join(" or ")} status to transition to ${orderStatus}`);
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
        this.bulkUpdateOrderStatusByFilter = async ({ kitchenDate, deliveryArea, deliveryWindow, customerNotes, orderStatus, }) => {
            const allowedTransitions = {
                [orders_types_1.OrderStatus.InKitchen]: [orders_types_1.OrderStatus.Scheduled],
                [orders_types_1.OrderStatus.Prepared]: [orders_types_1.OrderStatus.InKitchen],
            };
            const requiredStatuses = allowedTransitions[orderStatus];
            const filter = {
                kitchenDate: (0, date_orders_utils_1.parseEncodedQueryDateToISO)(kitchenDate),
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
            }
            else if (customerNotes === "without_notes") {
                filter.customerNotes = { $in: [null, ""] };
            }
            const matchingOrders = await this.orderRepository.findAllDataInCollection({
                filter,
                options: { select: "_id", lean: true },
            });
            (0, appAssert_utils_1.default)(matchingOrders.length > 0, httpStatusCode_1.NOT_FOUND, "No matching orders found for the selected filters");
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
