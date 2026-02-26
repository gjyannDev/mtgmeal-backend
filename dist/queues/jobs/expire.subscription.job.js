"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const luxon_1 = require("luxon");
const subscription_repository_1 = __importDefault(require("../../modules/orders/repository/subscription.repository"));
const orders_types_1 = require("../../modules/orders/types/orders.types");
const logs_utils_1 = require("../../utils/logs.utils");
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
const subscriptionRepository = new subscription_repository_1.default();
agenda_client_1.default.define("expire subscriptions", { concurrency: 1 }, async (job) => {
    const startTime = Date.now();
    const now = luxon_1.DateTime.now().setZone("Asia/Manila");
    const todayStart = now.startOf("day").toJSDate();
    console.log("=".repeat(60));
    console.log("Expire Subscriptions Job Started");
    console.log("Time:", now.toISO());
    console.log("Checking subscriptions with endDate before:", todayStart);
    console.log("=".repeat(60));
    try {
        const result = await subscriptionRepository.updateMany({
            filter: {
                subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
                endDate: { $lt: todayStart },
            },
            update: {
                subscriptionStatus: orders_types_1.SubscriptionStatus.Completed,
            },
        });
        const modifiedCount = result && "modifiedCount" in result ? result.modifiedCount : 0;
        const duration = Date.now() - startTime;
        console.log("=".repeat(60));
        console.log("Expire Subscriptions Job Completed");
        console.log(`Subscriptions Expired: ${modifiedCount}`);
        console.log(`Duration: ${duration}ms`);
        console.log("=".repeat(60));
    }
    catch (error) {
        logs_utils_1.logger.error("Expire Subscriptions Job Failed: %s", error?.message ?? error);
        throw error;
    }
});
