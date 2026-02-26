"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../constants/httpStatusCode");
const checkout_orchestrator_1 = require("../../modules/orders/orchestrator/checkout.orchestrator");
const appAssert_utils_1 = __importDefault(require("../../utils/appAssert.utils"));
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
    }
});
//TODO: Need to do something to make it work
agenda_client_1.default.define("process failed payment", { concurrency: 10 }, async (job) => {
    const { paymentId } = job.attrs.data;
    (0, appAssert_utils_1.default)(paymentId, httpStatusCode_1.NOT_FOUND, "Invalid Parameter");
    console.log("Processing failed payment:", paymentId);
    // TODO: notify customer, retry logic, update DB status
});
