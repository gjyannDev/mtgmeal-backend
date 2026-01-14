import agenda from "./agenda.client";

export async function registerSchedules() {
  // Cancel existing jobs to prevent duplicates on server restart
  await agenda.cancel({ name: "deduct daily kitchen stock" });
  await agenda.cancel({ name: "check stock alerts" });

  await agenda.every(
    "59 23 * * *", // 23:59 every day
    "deduct daily kitchen stock",
    {}, // job data (optional)
    { timezone: "Asia/Manila", skipImmediate: true }
  );

  // NEW: Check stock alerts twice daily
  // 8 AM - Morning check (start day with alert awareness)
  // 4 PM - Afternoon check (after day's activity)
  await agenda.every(
    "0 8,16 * * *",
    "check stock alerts",
    {},
    { timezone: "Asia/Manila", skipImmediate: true }
  );
}
