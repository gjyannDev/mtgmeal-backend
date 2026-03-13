import { Job } from "agenda";
import { syncAllWeeklySlotCounters } from "../../modules/orders/services/weekly-slot.services";
import { logger } from "../../utils/logs.utils";
import agenda from "../agenda.client";

agenda.define("sync weekly slot counters", async (job: Job) => {
  try {
    await syncAllWeeklySlotCounters();
    logger.info("Weekly slot counter sync completed");
  } catch (error: any) {
    logger.error(
      "Failed to sync weekly slot counters: %s",
      error?.message ?? error,
    );
    job.fail(error?.message ?? "Unknown error syncing slot counters");
    await job.save();
    throw error;
  }
});
