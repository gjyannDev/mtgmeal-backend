import agenda from "./agenda.client";

const options = {
  timezone: "Asia/Manila",
  skipImmediate: true,
  unique: true,
} as any;

export async function registerSchedules() {
  await agenda.every("59 23 * * *", "deduct daily kitchen stock", {}, options);

  await agenda.every("0 8 * * *", "check stock alerts", {}, options);

  await agenda.every("59 23 * * *", "check stock alerts", {}, options);

  await agenda.every("0 18 * * 4", "weekly menu reminder", {}, options);

  await agenda.every("0 9 * * *", "subscription ending reminder", {}, options);

  await agenda.every("0 0 * * *", "expire subscriptions", {}, options);

  await agenda.every("59 23 * * *", "flag stale orders", {}, options);

  await agenda.every(
    "0 * * * *",
    "auto approve stale cancellations",
    {},
    options,
  );
}
