"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const luxon_1 = require("luxon");
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const notification_handler_1 = __importDefault(require("../../modules/notifications/services/handlers/notification.handler"));
const notification_services_1 = __importDefault(require("../../modules/notifications/services/notification.services"));
const notification_repository_1 = __importDefault(require("../../modules/notifications/repository/notification.repository"));
const sse_instance_1 = require("../../modules/notifications/config/sse.instance");
const orders_types_1 = require("../../modules/orders/types/orders.types");
const logs_utils_1 = require("../../utils/logs.utils");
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
const orderRepository = new order_repository_1.default();
const notificationRepository = new notification_repository_1.default();
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const notificationHandler = new notification_handler_1.default(notificationService);
agenda_client_1.default.define("flag stale orders", { concurrency: 1 }, async (job) => {
    const startTime = Date.now();
    const now = luxon_1.DateTime.now().setZone("Asia/Manila");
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
                    $in: [orders_types_1.OrderStatus.InKitchen, orders_types_1.OrderStatus.Prepared],
                },
                deliveryDate: { $lt: todayISO },
            },
            options: {
                select: "_id orderStatus deliveryDate kitchenDate mealPlanName deliveryArea",
                lean: true,
            },
        });
        const count = staleOrders.length;
        const duration = Date.now() - startTime;
        if (count > 0) {
            console.log(`⚠️  Found ${count} stale order(s):`);
            for (const order of staleOrders) {
                console.log(`  - Order ${order._id}: status=${order.orderStatus}, deliveryDate=${order.deliveryDate}, area=${order.deliveryArea}`);
            }
            // Group by status for the notification message
            const inKitchenCount = staleOrders.filter((o) => o.orderStatus === orders_types_1.OrderStatus.InKitchen).length;
            const preparedCount = staleOrders.filter((o) => o.orderStatus === orders_types_1.OrderStatus.Prepared).length;
            const parts = [];
            if (inKitchenCount > 0)
                parts.push(`${inKitchenCount} in_kitchen`);
            if (preparedCount > 0)
                parts.push(`${preparedCount} prepared`);
            await notificationHandler.createStockDeductionNotification({
                kitchenDate: todayISO,
                status: "failed",
                ingredientsDeducted: 0,
                shortages: [
                    `${count} stale order(s) detected (${parts.join(", ")}). These orders have passed their delivery date but were never delivered.`,
                ],
            });
        }
        else {
            console.log("✓ No stale orders found.");
        }
        console.log("=".repeat(60));
        console.log("Flag Stale Orders Job Completed");
        console.log(`Stale Orders Found: ${count}`);
        console.log(`Duration: ${duration}ms`);
        console.log("=".repeat(60));
    }
    catch (error) {
        logs_utils_1.logger.error("Flag Stale Orders Job Failed: %s", error?.message ?? error);
        throw error;
    }
});
