import { Job } from "agenda";
import agenda from "@/queues/agenda.client";

// Import repositories
import ItemRepository from "@/modules/inventory/repository/item.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import StockAlertService from "@/modules/inventory/services/stock.alert.services";
import { DateTime } from "luxon";
import StockNotificationHandler from "@/modules/notifications/services/handlers/stock.notification.handler";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import { sseService } from "@/modules/notifications/config/sse.instance";

/**
 * Stock Alert Job
 *
 * Purpose: Periodically check inventory levels and create/update notifications
 *
 * Schedule: Runs twice daily (8 AM and 4 PM Manila time)
 *
 * Why twice daily?
 * - Morning (8 AM): Start the day knowing what needs ordering
 * - Afternoon (4 PM): Check again after day's orders/deductions
 *
 * Process:
 * 1. Calculate two-week forecast for all items
 * 2. Compare current stock vs future demand
 * 3. Create/update notifications for low stock items
 * 4. Auto-dismiss notifications for items now sufficient
 *
 * This job is "stateless" - it calculates fresh each time
 * No need to track what changed, just recalculate everything
 */

// Initialize repositories
const itemRepository = new ItemRepository();
const orderRepository = new OrderRepository();
const notificationRepository = new NotificationRepository();

// Initialize services
const twoWeekForecastService = new TwoWeekForecastService(
  orderRepository,
  itemRepository
);

const notificationService = new NotificationService(
  notificationRepository,
  sseService
);
const stockNotificationHandler = new StockNotificationHandler(
  notificationService
);

const stockAlertService = new StockAlertService(
  notificationRepository,
  twoWeekForecastService,
  stockNotificationHandler
);

/**
 * Define the job
 *
 * concurrency: 1 - Only run one instance at a time
 * This prevents multiple overlapping checks
 */
agenda.define("check stock alerts", { concurrency: 1 }, async (job: Job) => {
  const startTime = Date.now();
  const now = DateTime.now().setZone("Asia/Manila");
  const nextRunAt = job.attrs.nextRunAt
    ? DateTime.fromJSDate(job.attrs.nextRunAt).setZone("Asia/Manila")
    : null;

  // Skip if this run is more than 1 minute late
  if (nextRunAt && nextRunAt < now.minus({ minutes: 1 })) {
    console.log("Skipped delayed stock alert run");
    return;
  }

  console.log("=".repeat(60));
  console.log("Stock Alert Check Started");
  console.log("Time:", new Date().toISOString());
  console.log("=".repeat(60));

  try {
    // Run the alert check
    const result = await stockAlertService.checkAndCreateStockAlerts();

    const duration = Date.now() - startTime;

    console.log("\n" + "=".repeat(60));
    console.log("Stock Alert Check Completed Successfully");
    console.log("=".repeat(60));
    console.log(`Duration: ${duration}ms`);
    console.log(`Items Checked: ${result.checked}`);
    console.log(`Alerts Created: ${result.alertsCreated}`);
    console.log(`Alerts Updated: ${result.alertsUpdated}`);
    console.log(`Alerts Dismissed: ${result.alertsDismissed}`);
    console.log("=".repeat(60) + "\n");

    // If critical alerts were created, could send additional notifications here
    // e.g., send email/SMS to admin for critical items
    const criticalAlerts = result.notifications.filter(
      (n) => n.priority === "critical"
    );

    if (criticalAlerts.length > 0) {
      console.log(`⚠️  ${criticalAlerts.length} CRITICAL alerts created!`);
      // TODO: Send email/SMS notification
    }

    return result;
  } catch (error) {
    console.error("❌ Stock Alert Check Failed:");
    console.error(error);
    throw error; // Re-throw so agenda marks job as failed
  }
});

export default agenda;
