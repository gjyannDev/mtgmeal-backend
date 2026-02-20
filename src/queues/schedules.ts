import agenda from "./agenda.client";

export async function registerSchedules() {
  // Cancel existing jobs to prevent duplicates on server restart
  await agenda.cancel({ name: "deduct daily kitchen stock" });
  await agenda.cancel({ name: "check stock alerts" });
  await agenda.cancel({ name: "weekly menu reminder" });
  await agenda.cancel({ name: "subscription ending reminder" });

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
}
