import { Job } from "agenda";
import { DateTime } from "luxon";
import agenda from "@/queues/agenda.client";
import CancellationRequestRepository from "@/modules/orders/repository/cancellation-request.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import DeliveryTaskRepository from "@/modules/delivery/repository/delivery-task.repository";
import UserRepository from "@/modules/user/repository/user.repository";
import AddressRepository from "@/modules/user/repository/address.repository";
import AdminOrderService from "@/modules/orders/services/admin-orders.services";
import { CancellationRequestStatus } from "@/modules/orders/types/cancellation-request.types";
import { logger } from "@/utils/logs.utils";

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

const cancellationRequestRepository = new CancellationRequestRepository();
const subscriptionRepository = new SubscriptionRepository();
const orderRepository = new OrderRepository();
const deliveryTaskRepository = new DeliveryTaskRepository();
const userRepository = new UserRepository();
const addressRepository = new AddressRepository();

const adminOrderService = new AdminOrderService(
  cancellationRequestRepository,
  subscriptionRepository,
  orderRepository,
  deliveryTaskRepository,
  userRepository,
  addressRepository,
);

agenda.define(
  "auto approve stale cancellations",
  { concurrency: 1 },
  async (job: Job) => {
    const startTime = Date.now();
    const now = DateTime.now().setZone("Asia/Manila");
    const cutoff = now.minus({ hours: AUTO_APPROVE_AFTER_HOURS }).toJSDate();

    console.log("=".repeat(60));
    console.log("Auto-Approve Stale Cancellations Job Started");
    console.log("Time:", now.toISO());
    console.log(
      `Auto-approving requests pending for more than ${AUTO_APPROVE_AFTER_HOURS}h (before ${cutoff.toISOString()})`,
    );
    console.log("=".repeat(60));

    let approved = 0;
    let failed = 0;

    try {
      // Find all pending requests that are older than the cutoff
      const staleRequests =
        await cancellationRequestRepository.findAllDataInCollection({
          filter: {
            status: CancellationRequestStatus.Pending,
            createdAt: { $lte: cutoff },
          },
          options: {
            select: "_id",
            lean: true,
          },
        });

      logger.info(
        "Auto-approve job: found %d stale pending cancellation request(s)",
        staleRequests.length,
      );

      for (const req of staleRequests) {
        const requestId = req._id.toString();
        try {
          await adminOrderService.processCancellationRequest({
            requestId,
            status: CancellationRequestStatus.Approved,
            // null = system-initiated — no human admin involved
            processedBy: null,
            adminNotes:
              `Automatically approved by system after ${AUTO_APPROVE_AFTER_HOURS} hours ` +
              `without admin action. Refund calculated at time of auto-approval.`,
          });
          approved++;
          logger.info("Auto-approved cancellation request %s", requestId);
        } catch (err) {
          failed++;
          logger.error(
            "Auto-approve failed for request %s: %s",
            requestId,
            (err as Error)?.message ?? err,
          );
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
    } catch (error) {
      logger.error(
        "Auto-Approve Stale Cancellations Job Failed: %s",
        (error as Error)?.message ?? error,
      );
      throw error;
    }
  },
);
