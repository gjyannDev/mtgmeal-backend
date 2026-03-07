"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const qrcode_1 = __importDefault(require("qrcode"));
const luxon_1 = require("luxon");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const orders_types_1 = require("../../../modules/orders/types/orders.types");
const delivery_label_types_1 = require("../types/delivery-label.types");
const delivery_task_types_1 = require("../types/delivery-task.types");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const env_1 = require("../../../config/env");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const notification_handler_1 = __importDefault(require("../../../modules/notifications/services/handlers/notification.handler"));
const notification_services_1 = __importDefault(require("../../../modules/notifications/services/notification.services"));
const notification_repository_1 = __importDefault(require("../../../modules/notifications/repository/notification.repository"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const logs_utils_1 = require("../../../utils/logs.utils");
const user_repository_1 = __importDefault(require("../../../modules/user/repository/user.repository"));
const address_repository_1 = __importDefault(require("../../../modules/user/repository/address.repository"));
class DeliveryLabelService {
    constructor(deliveryLabelRepository, deliveryTaskRepository, orderRepository) {
        this.deliveryLabelRepository = deliveryLabelRepository;
        this.deliveryTaskRepository = deliveryTaskRepository;
        this.orderRepository = orderRepository;
        this.generateJsonWebToken = (labelId, assignedRiderId, deliveryArea, deliveryWindow) => {
            const payload = {
                labelId,
                assignedRiderId: assignedRiderId.toString(),
                purpose: "qr-scan-validation",
                deliveryArea,
                deliveryWindow,
                role: "rider",
            };
            return jsonwebtoken_1.default.sign(payload, env_1.QR_CODE_JWT_SECRET);
        };
        this.verifyJsonWebToken = (token) => {
            try {
                const decoded = jsonwebtoken_1.default.verify(token, env_1.QR_CODE_JWT_SECRET);
                return decoded;
            }
            catch {
                return null;
            }
        };
        this.generateQrCodeDataUrl = async (token) => {
            return await qrcode_1.default.toDataURL(token, {
                errorCorrectionLevel: "L",
                type: "image/png",
                width: 300,
                margin: 4,
            });
        };
        this.isValidRiderStatusTransition = (currentStatus, newStatus) => {
            const validTransitions = {
                [delivery_task_types_1.DeliveryTaskStatus.Pending]: [],
                [delivery_task_types_1.DeliveryTaskStatus.Assigned]: [delivery_task_types_1.DeliveryTaskStatus.OutForDelivery],
                [delivery_task_types_1.DeliveryTaskStatus.OutForDelivery]: [
                    delivery_task_types_1.DeliveryTaskStatus.Completed,
                    delivery_task_types_1.DeliveryTaskStatus.OnHold,
                ],
                [delivery_task_types_1.DeliveryTaskStatus.Completed]: [],
                [delivery_task_types_1.DeliveryTaskStatus.Cancelled]: [],
                [delivery_task_types_1.DeliveryTaskStatus.OnHold]: [],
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
        this.generateLabels = async ({ deliveryDate, deliveryWindow, deliveryArea, }) => {
            const filter = {
                deliveryDate,
                taskStatus: {
                    $in: [delivery_task_types_1.DeliveryTaskStatus.Assigned, delivery_task_types_1.DeliveryTaskStatus.OutForDelivery],
                },
            };
            if (deliveryWindow)
                filter.deliveryWindow = deliveryWindow;
            if (deliveryArea)
                filter.deliveryArea = deliveryArea;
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
            const labelsWithoutQr = [];
            for (const task of tasks) {
                const address = task.addressId;
                const orderIds = task.orderIds;
                const totalBags = orderIds.length;
                for (let bagIndex = 0; bagIndex < orderIds.length; bagIndex++) {
                    const order = orderIds[bagIndex];
                    const orderId = order._id;
                    const existingLabel = await this.deliveryLabelCrud.findOne({
                        filter: { orderId },
                    });
                    let label;
                    if (existingLabel) {
                        if (existingLabel.validDate !== deliveryDate ||
                            existingLabel.tokenStatus === delivery_label_types_1.LabelTokenStatus.Expired) {
                            // Generate new token with existing label ID
                            const newToken = this.generateJsonWebToken(existingLabel._id.toString(), task?.assignedRiderId ?? "", deliveryArea ?? "", deliveryWindow ?? "");
                            label = await this.deliveryLabelCrud.findByIdAndUpdate({
                                id: existingLabel._id.toString(),
                                update: {
                                    deliveryTaskId: task._id,
                                    token: newToken,
                                    validDate: deliveryDate,
                                    tokenStatus: delivery_label_types_1.LabelTokenStatus.Active,
                                    usedAt: null,
                                    generatedAt: new Date(),
                                    scanHistory: [],
                                },
                            });
                        }
                        else {
                            label = existingLabel;
                        }
                    }
                    else {
                        // Create label first with placeholder token
                        const newLabel = await this.deliveryLabelRepository.create({
                            deliveryTaskId: task._id,
                            orderId,
                            token: "pending", // Temporary placeholder
                            validDate: deliveryDate,
                            tokenStatus: delivery_label_types_1.LabelTokenStatus.Active,
                            usedAt: null,
                            generatedAt: new Date(),
                            scanHistory: [],
                        });
                        // Generate token with the new label ID
                        const newToken = this.generateJsonWebToken(newLabel._id.toString(), task?.assignedRiderId ?? "", deliveryArea ?? "", deliveryWindow ?? "");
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
                        orderIds: orderIds.map((o) => o._id.toString()),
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
                        meals: (order.meals || []).map((m) => ({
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
            const labels = [];
            for (let i = 0; i < labelsWithoutQr.length; i += QR_BATCH_SIZE) {
                const batch = labelsWithoutQr.slice(i, i + QR_BATCH_SIZE);
                const qrCodes = await Promise.all(batch.map((l) => this.generateQrCodeDataUrl(l.token)));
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
        this.validateToken = async (token) => {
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
                filter: { _id: new mongoose_1.default.Types.ObjectId(decoded.labelId) },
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
                    errorMessage: "QR code has been regenerated. Please use the new QR code.",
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
            if (label.tokenStatus === delivery_label_types_1.LabelTokenStatus.Expired) {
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
                isReadOnly: label.tokenStatus === delivery_label_types_1.LabelTokenStatus.Used,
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
        this.getDeliveryDetailsByToken = async (token, riderId, ipAddress) => {
            const validation = await this.validateToken(token);
            (0, appAssert_utils_1.default)(validation.isValid, httpStatusCode_1.BAD_REQUEST, validation.errorMessage || "Invalid token", "QR_TOKEN_INVALID" /* AppErrorCode.QR_TOKEN_INVALID */);
            // Note: Completed/cancelled tasks can still be viewed (isReadOnly will be true)
            // The updateStatusViaQr method enforces the read-only protection for status changes
            // Use updateOne with $push to add scan history entry
            await this.deliveryLabelRepository.updateOne({
                filter: { _id: validation.label._id },
                update: {
                    $push: {
                        scanHistory: {
                            scannedAt: new Date(),
                            riderId: riderId ? new mongoose_1.default.Types.ObjectId(riderId) : null,
                            action: delivery_label_types_1.QrScanAction.View,
                            ipAddress,
                        },
                    },
                },
            });
            return {
                isReadOnly: validation.isReadOnly,
                deliveryTaskId: validation.label.deliveryTaskId,
                orderId: validation.label.orderId,
                tokenStatus: validation.label.tokenStatus,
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
        this.updateStatusViaQr = async ({ token, status, riderId, notes, holdReason, ipAddress, proofOfDeliveryUrl, }) => {
            const validation = await this.validateToken(token);
            (0, appAssert_utils_1.default)(validation.isValid, httpStatusCode_1.BAD_REQUEST, validation.errorMessage || "Invalid token", "QR_TOKEN_INVALID" /* AppErrorCode.QR_TOKEN_INVALID */);
            (0, appAssert_utils_1.default)(!validation.isReadOnly, httpStatusCode_1.FORBIDDEN, "This delivery has already been completed. Status cannot be changed.", "QR_TOKEN_ALREADY_USED" /* AppErrorCode.QR_TOKEN_ALREADY_USED */);
            const task = validation.deliveryTask;
            const newStatus = status;
            (0, appAssert_utils_1.default)(this.isValidRiderStatusTransition(task.taskStatus, newStatus), httpStatusCode_1.BAD_REQUEST, `Cannot change status from "${task.taskStatus}" to "${newStatus}"`, "INVALID_STATUS_TRANSITION" /* AppErrorCode.INVALID_STATUS_TRANSITION */);
            // Map task status to order status for synchronization
            const orderStatusMap = {
                [delivery_task_types_1.DeliveryTaskStatus.Pending]: orders_types_1.OrderStatus.Prepared,
                [delivery_task_types_1.DeliveryTaskStatus.Assigned]: orders_types_1.OrderStatus.Assigned,
                [delivery_task_types_1.DeliveryTaskStatus.OutForDelivery]: orders_types_1.OrderStatus.OutForDelivery,
                [delivery_task_types_1.DeliveryTaskStatus.Completed]: orders_types_1.OrderStatus.Delivered,
                [delivery_task_types_1.DeliveryTaskStatus.Cancelled]: orders_types_1.OrderStatus.Cancelled,
                [delivery_task_types_1.DeliveryTaskStatus.OnHold]: orders_types_1.OrderStatus.OnHold,
            };
            return this.deliveryLabelCrud.withTransaction(async (session) => {
                const previousStatus = task.taskStatus;
                // ── All status changes are task-level ────────────────────────────
                // Scanning ANY one QR for a stop affects the whole task + all its orders.
                // (Same behaviour for out_for_delivery, completed, and cancelled.)
                const taskUpdateData = {
                    taskStatus: newStatus,
                };
                if (notes)
                    taskUpdateData.notes = notes;
                if (newStatus === delivery_task_types_1.DeliveryTaskStatus.Completed) {
                    taskUpdateData.completedAt = new Date();
                    if (proofOfDeliveryUrl)
                        taskUpdateData.proofOfDeliveryUrl = proofOfDeliveryUrl;
                }
                if (newStatus === delivery_task_types_1.DeliveryTaskStatus.OnHold) {
                    if (holdReason)
                        taskUpdateData.holdReason = holdReason;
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
                if (newStatus === delivery_task_types_1.DeliveryTaskStatus.OnHold && task.orderIds?.length) {
                    await this.rescheduleOnHoldOrders(task, session);
                }
                // Mark ALL labels for this task as Used when completed, log scan on all
                const labelSetFields = newStatus === delivery_task_types_1.DeliveryTaskStatus.Completed
                    ? { tokenStatus: delivery_label_types_1.LabelTokenStatus.Used, usedAt: new Date() }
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
                                riderId: riderId ? new mongoose_1.default.Types.ObjectId(riderId) : null,
                                action: delivery_label_types_1.QrScanAction.StatusUpdate,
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
                    isNowReadOnly: newStatus === delivery_task_types_1.DeliveryTaskStatus.Completed,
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
        this.rescheduleOnHoldOrders = async (task, session) => {
            const orders = await this.orderRepository.findAllDataInCollection({
                filter: { _id: { $in: task.orderIds } },
                options: { session, lean: true },
            });
            // Next delivery day in Asia/Manila timezone
            const nextDeliveryDate = luxon_1.DateTime.fromISO(task.deliveryDate, {
                zone: "Asia/Manila",
            })
                .plus({ days: 1 })
                .toISODate();
            const rescheduableOrderIds = [];
            const secondAttemptOrders = [];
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
                }
                else {
                    // 1st attempt — full reset for clean re-grouping
                    rescheduableOrderIds.push(order._id);
                    const updateData = {
                        holdAttempts: newAttempts,
                        deliveryDate: nextDeliveryDate,
                        deliveryTaskId: null,
                        orderStatus: orders_types_1.OrderStatus.Scheduled,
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
                    logs_utils_1.logger.warn("Failed to send on-hold second attempt notification for task %s: %s", task._id, err?.message ?? err);
                });
            }
        };
        /**
         * Sends admin notification when a delivery fails for the second time.
         * This is called asynchronously (non-blocking) after the transaction commits.
         */
        this.fireOnHoldSecondAttemptNotification = async (task) => {
            const notificationRepository = new notification_repository_1.default();
            const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
            const notificationHandler = new notification_handler_1.default(notificationService);
            const userRepository = new user_repository_1.default();
            const addressRepository = new address_repository_1.default();
            const user = await userRepository.findById({
                id: task.userId.toString(),
                options: { select: "email", lean: true },
            });
            const address = await addressRepository.findOne({
                filter: { userId: task.userId, isDefault: true },
                options: { select: "fullName", lean: true },
            });
            const customerName = address?.fullName || user?.email?.split("@")[0] || "Customer";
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
        this.expireLabelsForDate = async (date) => {
            return this.deliveryLabelRepository.updateMany({
                filter: {
                    validDate: date,
                    tokenStatus: delivery_label_types_1.LabelTokenStatus.Active,
                },
                update: {
                    $set: { tokenStatus: delivery_label_types_1.LabelTokenStatus.Expired },
                },
            });
        };
        this.getLabelsByTaskId = async (taskId) => {
            return this.deliveryLabelRepository.findAllDataInCollection({
                filter: { deliveryTaskId: new mongoose_1.default.Types.ObjectId(taskId) },
            });
        };
        this.deliveryLabelCrud = new BaseService_1.default(deliveryLabelRepository);
        this.deliveryTaskCrud = new BaseService_1.default(deliveryTaskRepository);
        this.orderCrud = new BaseService_1.default(orderRepository);
    }
}
exports.default = DeliveryLabelService;
