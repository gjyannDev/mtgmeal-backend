"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
// Import repositories
const item_repository_1 = __importDefault(require("../../modules/inventory/repository/item.repository"));
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const two_week_forecast_services_1 = __importDefault(require("../../modules/inventory/services/two-week.forecast.services"));
const stock_alert_services_1 = __importDefault(require("../../modules/inventory/services/stock.alert.services"));
const luxon_1 = require("luxon");
const notification_handler_1 = __importDefault(require("../../modules/notifications/services/handlers/notification.handler"));
const notification_repository_1 = __importDefault(require("../../modules/notifications/repository/notification.repository"));
const notification_services_1 = __importDefault(require("../../modules/notifications/services/notification.services"));
const sse_instance_1 = require("../../modules/notifications/config/sse.instance");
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
const itemRepository = new item_repository_1.default();
const orderRepository = new order_repository_1.default();
const notificationRepository = new notification_repository_1.default();
// Initialize services
const twoWeekForecastService = new two_week_forecast_services_1.default(orderRepository, itemRepository);
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const stockNotificationHandler = new notification_handler_1.default(notificationService);
const stockAlertService = new stock_alert_services_1.default(notificationRepository, twoWeekForecastService, stockNotificationHandler);
/**
 * Define the job
 *
 * concurrency: 1 - Only run one instance at a time
 * This prevents multiple overlapping checks
 */
agenda_client_1.default.define("check stock alerts", { concurrency: 1 }, async (job) => {
    const startTime = Date.now();
    const now = luxon_1.DateTime.now().setZone("Asia/Manila");
    const nextRunAt = job.attrs.nextRunAt
        ? luxon_1.DateTime.fromJSDate(job.attrs.nextRunAt).setZone("Asia/Manila")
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
        const criticalAlerts = result.notifications.filter((n) => n.priority === "critical");
        if (criticalAlerts.length > 0) {
            console.log(`⚠️  ${criticalAlerts.length} CRITICAL alerts created!`);
            // TODO: Send email/SMS notification
        }
        return result;
    }
    catch (error) {
        console.error("❌ Stock Alert Check Failed:");
        console.error(error);
        throw error; // Re-throw so agenda marks job as failed
    }
});
exports.default = agenda_client_1.default;
