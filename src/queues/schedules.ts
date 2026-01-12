import agenda from "./agenda.client";

export async function registerSchedules() {
  await agenda.every(
    "59 23 * * *", // 23:59 every day
    "deduct daily kitchen stock",
    {}, // job data (optional)
    { timezone: "Asia/Manila" }
  );
}
