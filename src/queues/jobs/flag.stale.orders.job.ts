import { Job } from "agenda";
import agenda from "@/queues/agenda.client";
import { DateTime } from "luxon";
import OrderRepository from "@/modules/orders/repository/order.repository";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationService from "@/modules/notifications/services/notification.services";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { sseService } from "@/modules/notifications/config/sse.instance";
import { OrderStatus } from "@/modules/orders/types/orders.types";
import { logger } from "@/utils/logs.utils";

/**
 * Flag Stale Orders Job
 *
 * Purpose: Detect orders still in "in_kitchen" or "prepared" status
 *          whose deliveryDate has already passed — these indicate
 *          delivery failures or data inconsistencies.
 *
 * Schedule: Runs every day at 11:59 PM Manila time
 *
 * Process:
 * 1. Find orders with status "in_kitchen" or "prepared" where deliveryDate < today
 * 2. Log each stale order for ops visibility
 * 3. Create a notification for admins if any stale orders exist
 */

const orderRepository = new OrderRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

agenda.define("flag stale orders", { concurrency: 1 }, async (job: Job) => {
  const startTime = Date.now();
  const now = DateTime.now().setZone("Asia/Manila");
  const todayISO = now.toFormat("yyyy-MM-dd");

  console.log("=".repeat(60));
  console.log("Flag Stale Orders Job Started");
  console.log("Time:", now.toISO());
  console.log("Checking orders with deliveryDate before:", todayISO);
  console.log("=".repeat(60));

  try {
    const staleOrders = await orderRepository.findAllDataInCollection({
      filter: {
        orderStatus: {
          $in: [OrderStatus.InKitchen, OrderStatus.Prepared],
        },
        deliveryDate: { $lt: todayISO },
      },
      options: {
        select:
          "_id orderStatus deliveryDate kitchenDate mealPlanName deliveryArea",
        lean: true,
      },
    });

    const count = staleOrders.length;
    const duration = Date.now() - startTime;

    if (count > 0) {
      console.log(`⚠️  Found ${count} stale order(s):`);
      for (const order of staleOrders) {
        console.log(
          `  - Order ${order._id}: status=${order.orderStatus}, deliveryDate=${order.deliveryDate}, area=${order.deliveryArea}`,
        );
      }

      // Group by status for the notification message
      const inKitchenCount = staleOrders.filter(
        (o) => o.orderStatus === OrderStatus.InKitchen,
      ).length;
      const preparedCount = staleOrders.filter(
        (o) => o.orderStatus === OrderStatus.Prepared,
      ).length;

      const parts: string[] = [];
      if (inKitchenCount > 0) parts.push(`${inKitchenCount} in_kitchen`);
      if (preparedCount > 0) parts.push(`${preparedCount} prepared`);

      await notificationHandler.createStockDeductionNotification({
        kitchenDate: todayISO,
        status: "failed",
        ingredientsDeducted: 0,
        shortages: [
          `${count} stale order(s) detected (${parts.join(", ")}). These orders have passed their delivery date but were never delivered.`,
        ],
      });
    } else {
      console.log("✓ No stale orders found.");
    }

    console.log("=".repeat(60));
    console.log("Flag Stale Orders Job Completed");
    console.log(`Stale Orders Found: ${count}`);
    console.log(`Duration: ${duration}ms`);
    console.log("=".repeat(60));
  } catch (error) {
    logger.error(
      "Flag Stale Orders Job Failed: %s",
      (error as Error)?.message ?? error,
    );
    throw error;
  }
});
