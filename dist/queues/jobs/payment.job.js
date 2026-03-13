"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const checkout_orchestrator_1 = require("../../modules/orders/orchestrator/checkout.orchestrator");
const checkout_orchestrator_2 = require("../../modules/orders/orchestrator/checkout.orchestrator");
const weekly_slot_services_1 = require("../../modules/orders/services/weekly-slot.services");
const logs_utils_1 = require("../../utils/logs.utils");
const agenda_client_1 = __importDefault(require("../agenda.client"));
agenda_client_1.default.define("process payment webhook", { concurrency: 10 }, async (job) => {
    const event = job.attrs.data;
    const session = event.sessionData;
    const paymentEventId = event.paymentEventId;
    const paymentId = event.paymentId;
    if (!event)
        return;
    if (!session?.metadata) {
        logs_utils_1.logger.warn("Payment webhook job received session data with missing metadata (event: %s)", paymentEventId);
    }
    try {
        await (0, checkout_orchestrator_1.handleCheckoutProcessPaid)({
            sessionData: session,
            paymentEventId,
            paymentId,
        });
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to process job: %s", error?.message ?? error);
        // Mark job as failed so Agenda can retry it
        job.fail(error?.message ?? "Unknown error processing payment webhook");
        await job.save();
        throw error;
    }
});
agenda_client_1.default.define("process failed payment", { concurrency: 10 }, async (job) => {
    const event = job.attrs.data;
    if (!event)
        return;
    try {
        await (0, checkout_orchestrator_2.handleProcessFailedPayment)(event);
        // Release the reserved weekly slot if weekStart is present
        if (event.weekStart) {
            await (0, weekly_slot_services_1.releaseWeeklySlot)(event.weekStart);
        }
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to process failed payment job: %s", error?.message ?? error);
        job.fail(error?.message ?? "Unknown error processing failed payment");
        await job.save();
        throw error;
    }
});
