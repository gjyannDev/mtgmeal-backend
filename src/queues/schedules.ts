import agenda from "./agenda.client";

export async function registerSchedules() {
  // Cancel existing jobs to prevent duplicates on server restart
  await agenda.cancel({ name: "deduct daily kitchen stock" });
  await agenda.cancel({ name: "check stock alerts" });
  await agenda.cancel({ name: "weekly menu reminder" });
  await agenda.cancel({ name: "subscription ending reminder" });
  await agenda.cancel({ name: "expire subscriptions" });
  await agenda.cancel({ name: "flag stale orders" });
  await agenda.cancel({ name: "auto approve stale cancellations" });

  // 23:59 every day
  await agenda.every(
    "59 23 * * *",
    "deduct daily kitchen stock",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // NEW: Check stock alerts twice daily
  // 8 AM - Morning check (start day with alert awareness)
  // 4 PM - Afternoon check (after day's activity)
  await agenda.every(
    "0 8 * * *",
    "check stock alerts",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  await agenda.every(
    "59 23 * * *",
    "check stock alerts",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // Weekly menu reminder - Every Thursday at 6 PM
  // Reminds admins to publish the weekly menu for next week
  await agenda.every(
    "0 18 * * 4",
    "weekly menu reminder",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // Subscription ending reminder - Every day at 9 AM
  // Reminds customers 3 days and 1 day before their subscription ends
  await agenda.every(
    "0 9 * * *",
    "subscription ending reminder",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // Expire subscriptions - Every day at midnight
  // Marks active subscriptions past their endDate as completed
  await agenda.every(
    "0 0 * * *",
    "expire subscriptions",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // Flag stale orders - Every day at 11:59 PM
  // Detects orders still in_kitchen or prepared past their deliveryDate
  await agenda.every(
    "59 23 * * *",
    "flag stale orders",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );

  // Auto-approve stale cancellation requests - Every hour
  // Cancellation requests that remain pending for more than 48 hours are
  // automatically approved so days consumed during the wait are not lost.
  await agenda.every(
    "0 * * * *",
    "auto approve stale cancellations",
    {},
    { timezone: "Asia/Manila", skipImmediate: true },
  );
}
