import { Job } from "agenda";
import agenda from "@/queues/agenda.client";
import { DateTime } from "luxon";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import { sseService } from "@/modules/notifications/config/sse.instance";

/**
 * Weekly Menu Reminder Job
 *
 * Purpose: Remind admins to create and publish the weekly menu for the upcoming week
 *
 * Schedule: Runs every Thursday at 6 PM Manila time
 *
 * Why Thursday?
 * - Client creates the weekly menu every Thursday for the next week
 * - Evening reminder ensures they don't forget to create and publish it
 * - Menu must be ready before customers start planning for the upcoming week
 *
 * Process:
 * 1. Calculate the next week's date range (Monday to Sunday)
 * 2. Determine days until the deadline (Friday)
 * 3. Create a reminder notification for all admins
 */

// Initialize repositories and services
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

/**
 * Define the job
 *
 * concurrency: 1 - Only run one instance at a time
 */
agenda.define("weekly menu reminder", { concurrency: 1 }, async (job: Job) => {
  const startTime = Date.now();
  const now = DateTime.now().setZone("Asia/Manila");

  console.log("=".repeat(60));
  console.log("Weekly Menu Reminder Job Started");
  console.log("Time:", now.toISO());
  console.log("=".repeat(60));

  try {
    // Calculate next week's Monday (start of next week)
    const nextMonday = now.plus({ weeks: 1 }).startOf("week");
    const nextSunday = nextMonday.plus({ days: 6 });

    // Format dates for display
    const weekStartDate = nextMonday.toFormat("MMMM d, yyyy");
    const weekEndDate = nextSunday.toFormat("MMMM d, yyyy");

    // Calculate days until deadline (Friday - 1 day before the weekend)
    const friday = now.plus({ days: 1 }); // Thursday + 1 = Friday
    const daysUntilDeadline = Math.ceil(friday.diff(now, "days").days);

    console.log("Next Week:", weekStartDate, "-", weekEndDate);
    console.log("Days until deadline:", daysUntilDeadline);

    // Create the reminder notification
    await notificationHandler.createWeeklyMenuReminderNotification({
      weekStartDate,
      weekEndDate,
      daysUntilDeadline,
    });

    const duration = Date.now() - startTime;
    console.log("=".repeat(60));
    console.log("Weekly Menu Reminder Job Completed");
    console.log(`Duration: ${duration}ms`);
    console.log("=".repeat(60));
  } catch (error) {
    console.error("Weekly Menu Reminder Job Failed:", error);
    throw error;
  }
});

export default agenda;
