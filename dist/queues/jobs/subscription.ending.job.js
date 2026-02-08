"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const luxon_1 = require("luxon");
const subscription_repository_1 = __importDefault(require("../../modules/orders/repository/subscription.repository"));
const user_repository_1 = __importDefault(require("../../modules/user/repository/user.repository"));
const address_repository_1 = __importDefault(require("../../modules/user/repository/address.repository"));
const orders_types_1 = require("../../modules/orders/types/orders.types");
const email_services_1 = require("../../emails/email.services");
const templates_1 = require("../../emails/templates");
const env_1 = require("../../config/env");
const logs_utils_1 = require("../../utils/logs.utils");
/**
 * Subscription Ending Reminder Job
 *
 * Purpose: Remind customers that their subscription is about to end
 *
 * Schedule: Runs every day at 9 AM Manila time
 *
 * Process:
 * 1. Find all active subscriptions ending in 3 days or 1 day
 * 2. Send reminder emails to those customers
 * 3. Log the results
 *
 * Reminder Schedule:
 * - 3 days before: First reminder
 * - 1 day before: Final reminder
 */
// Initialize repositories
const subscriptionRepository = new subscription_repository_1.default();
const userRepository = new user_repository_1.default();
const addressRepository = new address_repository_1.default();
// Days before end date to send reminders
const REMINDER_DAYS = [3, 1];
/**
 * Define the job
 *
 * concurrency: 1 - Only run one instance at a time
 */
agenda_client_1.default.define("subscription ending reminder", { concurrency: 1 }, async (job) => {
    const startTime = Date.now();
    const now = luxon_1.DateTime.now().setZone("Asia/Manila");
    console.log("=".repeat(60));
    console.log("Subscription Ending Reminder Job Started");
    console.log("Time:", now.toISO());
    console.log("=".repeat(60));
    let emailsSent = 0;
    let errors = 0;
    try {
        for (const daysRemaining of REMINDER_DAYS) {
            // Calculate target end date
            const targetDate = now.plus({ days: daysRemaining }).startOf("day");
            const targetDateEnd = targetDate.endOf("day");
            console.log(`Checking subscriptions ending in ${daysRemaining} day(s):`, targetDate.toFormat("yyyy-MM-dd"));
            // Find active subscriptions ending on the target date
            const subscriptions = await subscriptionRepository.findAllDataInCollection({
                filter: {
                    subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
                    endDate: {
                        $gte: targetDate.toJSDate(),
                        $lte: targetDateEnd.toJSDate(),
                    },
                },
                options: {
                    select: "userId mealPlanName endDate",
                    lean: true,
                },
            });
            console.log(`Found ${subscriptions.length} subscription(s) ending in ${daysRemaining} day(s)`);
            // Send reminder emails
            for (const subscription of subscriptions) {
                try {
                    // Fetch user details
                    const user = await userRepository.findById({
                        id: subscription.userId.toString(),
                        options: { select: "email", lean: true },
                    });
                    if (!user?.email) {
                        console.warn(`User not found for subscription: ${subscription._id}`);
                        continue;
                    }
                    // Get user's default address for customer name
                    const address = await addressRepository.findOne({
                        filter: {
                            userId: subscription.userId,
                            isDefault: true,
                        },
                        options: { select: "fullName", lean: true },
                    });
                    const customerName = address?.fullName || user.email.split("@")[0] || "Customer";
                    // Send the reminder email
                    await (0, email_services_1.sendEmailWithReact)({
                        to: user.email,
                        subject: `Your Subscription is Ending in ${daysRemaining} Day${daysRemaining !== 1 ? "s" : ""}`,
                        react: (0, templates_1.SubscriptionEndingTemplate)({
                            customerName,
                            subscriptionType: subscription.mealPlanName,
                            endDate: luxon_1.DateTime.fromJSDate(subscription.endDate)
                                .setZone("Asia/Manila")
                                .toFormat("MMMM d, yyyy"),
                            daysRemaining,
                            renewUrl: `${env_1.APP_ORIGIN}/meal-plans`,
                        }),
                    });
                    emailsSent++;
                    console.log(`✓ Sent reminder to: ${user.email}`);
                }
                catch (emailError) {
                    errors++;
                    logs_utils_1.logger.error("Failed to send subscription ending reminder: %s", emailError?.message ?? emailError);
                }
            }
        }
        const duration = Date.now() - startTime;
        console.log("=".repeat(60));
        console.log("Subscription Ending Reminder Job Completed");
        console.log(`Emails Sent: ${emailsSent}`);
        console.log(`Errors: ${errors}`);
        console.log(`Duration: ${duration}ms`);
        console.log("=".repeat(60));
    }
    catch (error) {
        console.error("Subscription Ending Reminder Job Failed:", error);
        throw error;
    }
});
