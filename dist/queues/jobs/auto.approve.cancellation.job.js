"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const cancellation_request_repository_1 = __importDefault(require("../../modules/orders/repository/cancellation-request.repository"));
const subscription_repository_1 = __importDefault(require("../../modules/orders/repository/subscription.repository"));
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const delivery_task_repository_1 = __importDefault(require("../../modules/delivery/repository/delivery-task.repository"));
const user_repository_1 = __importDefault(require("../../modules/user/repository/user.repository"));
const address_repository_1 = __importDefault(require("../../modules/user/repository/address.repository"));
const admin_orders_services_1 = __importDefault(require("../../modules/orders/services/admin-orders.services"));
const cancellation_request_types_1 = require("../../modules/orders/types/cancellation-request.types");
const logs_utils_1 = require("../../utils/logs.utils");
/**
 * Auto-Approve Stale Cancellation Requests Job
 *
 * Purpose:
 *   When a customer submits a cancellation request, the admin has a 24–48 hour
 *   window to approve or reject it. If no action is taken within 48 hours the
 *   system auto-approves the request so that:
 *     - The customer is not penalised for admin inaction.
 *     - The refund is computed using the *live* day count at the moment of
 *       auto-approval (not the stale snapshot taken at request time), meaning
 *       any delivery days consumed during the wait are correctly excluded.
 *
 * Schedule: Every hour (see schedules.ts)
 */
const AUTO_APPROVE_AFTER_HOURS = 48;
const cancellationRequestRepository = new cancellation_request_repository_1.default();
const subscriptionRepository = new subscription_repository_1.default();
const orderRepository = new order_repository_1.default();
const deliveryTaskRepository = new delivery_task_repository_1.default();
const userRepository = new user_repository_1.default();
const addressRepository = new address_repository_1.default();
const adminOrderService = new admin_orders_services_1.default(cancellationRequestRepository, subscriptionRepository, orderRepository, deliveryTaskRepository, userRepository, addressRepository);
agenda_client_1.default.define("auto approve stale cancellations", { concurrency: 1 }, async (job) => {
    const startTime = Date.now();
    const now = luxon_1.DateTime.now().setZone("Asia/Manila");
    const cutoff = now.minus({ hours: AUTO_APPROVE_AFTER_HOURS }).toJSDate();
    console.log("=".repeat(60));
    console.log("Auto-Approve Stale Cancellations Job Started");
    console.log("Time:", now.toISO());
    console.log(`Auto-approving requests pending for more than ${AUTO_APPROVE_AFTER_HOURS}h (before ${cutoff.toISOString()})`);
    console.log("=".repeat(60));
    let approved = 0;
    let failed = 0;
    try {
        // Find all pending requests that are older than the cutoff
        const staleRequests = await cancellationRequestRepository.findAllDataInCollection({
            filter: {
                status: cancellation_request_types_1.CancellationRequestStatus.Pending,
                createdAt: { $lte: cutoff },
            },
            options: {
                select: "_id",
                lean: true,
            },
        });
        logs_utils_1.logger.info("Auto-approve job: found %d stale pending cancellation request(s)", staleRequests.length);
        for (const req of staleRequests) {
            const requestId = req._id.toString();
            try {
                await adminOrderService.processCancellationRequest({
                    requestId,
                    status: cancellation_request_types_1.CancellationRequestStatus.Approved,
                    // null = system-initiated — no human admin involved
                    processedBy: null,
                    adminNotes: `Automatically approved by system after ${AUTO_APPROVE_AFTER_HOURS} hours ` +
                        `without admin action. Refund calculated at time of auto-approval.`,
                });
                approved++;
                logs_utils_1.logger.info("Auto-approved cancellation request %s", requestId);
            }
            catch (err) {
                failed++;
                logs_utils_1.logger.error("Auto-approve failed for request %s: %s", requestId, err?.message ?? err);
                // Continue processing the remaining requests even if one fails
            }
        }
        const duration = Date.now() - startTime;
        console.log("=".repeat(60));
        console.log("Auto-Approve Stale Cancellations Job Completed");
        console.log(`Approved : ${approved}`);
        console.log(`Failed   : ${failed}`);
        console.log(`Duration : ${duration}ms`);
        console.log("=".repeat(60));
    }
    catch (error) {
        logs_utils_1.logger.error("Auto-Approve Stale Cancellations Job Failed: %s", error?.message ?? error);
        throw error;
    }
});
