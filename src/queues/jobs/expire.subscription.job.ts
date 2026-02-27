import { Job } from "agenda";
import agenda from "@/queues/agenda.client";
import { DateTime } from "luxon";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import { SubscriptionStatus } from "@/modules/orders/types/orders.types";
import { logger } from "@/utils/logs.utils";

/**
 * Expire Subscriptions Job
 *
 * Purpose: Mark active subscriptions past their endDate as completed
 *
 * Schedule: Runs every day at midnight (00:00) Manila time
 *
 * Process:
 * 1. Find all active subscriptions where endDate < start of today
 * 2. Bulk update their subscriptionStatus to "completed"
 * 3. Log the results
 */

const subscriptionRepository = new SubscriptionRepository();

agenda.define("expire subscriptions", { concurrency: 1 }, async (job: Job) => {
  const startTime = Date.now();
  const now = DateTime.now().setZone("Asia/Manila");
  const todayStart = now.startOf("day").toJSDate();

  console.log("=".repeat(60));
  console.log("Expire Subscriptions Job Started");
  console.log("Time:", now.toISO());
  console.log("Checking subscriptions with endDate before:", todayStart);
  console.log("=".repeat(60));

  try {
    const result = await subscriptionRepository.updateMany({
      filter: {
        subscriptionStatus: SubscriptionStatus.Active,
        endDate: { $lt: todayStart },
      },
      update: {
        subscriptionStatus: SubscriptionStatus.Completed,
      },
    });

    const modifiedCount =
      result && "modifiedCount" in result ? result.modifiedCount : 0;

    const duration = Date.now() - startTime;

    console.log("=".repeat(60));
    console.log("Expire Subscriptions Job Completed");
    console.log(`Subscriptions Expired: ${modifiedCount}`);
    console.log(`Duration: ${duration}ms`);
    console.log("=".repeat(60));
  } catch (error) {
    logger.error(
      "Expire Subscriptions Job Failed: %s",
      (error as Error)?.message ?? error,
    );
    throw error;
  }
});
