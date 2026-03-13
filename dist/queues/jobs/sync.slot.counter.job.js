"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const weekly_slot_services_1 = require("../../modules/orders/services/weekly-slot.services");
const logs_utils_1 = require("../../utils/logs.utils");
const agenda_client_1 = __importDefault(require("../agenda.client"));
agenda_client_1.default.define("sync weekly slot counters", async (job) => {
    try {
        await (0, weekly_slot_services_1.syncAllWeeklySlotCounters)();
        logs_utils_1.logger.info("Weekly slot counter sync completed");
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to sync weekly slot counters: %s", error?.message ?? error);
        job.fail(error?.message ?? "Unknown error syncing slot counters");
        await job.save();
        throw error;
    }
});
