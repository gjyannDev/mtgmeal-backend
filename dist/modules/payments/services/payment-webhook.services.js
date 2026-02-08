"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePaymentWebhookService = void 0;
const agenda_client_1 = __importDefault(require("../../../queues/agenda.client"));
const logs_utils_1 = require("../../../utils/logs.utils");
const handlePaymentWebhookService = async (type, event) => {
    switch (type) {
        case "checkout_session.payment.paid":
            await agenda_client_1.default.now("process payment webhook", { event });
            logs_utils_1.logger.info("Enqueued payment.paid event %s to Agenda", event);
            break;
        case "checkout_session.payment.expired":
        case "checkout_session.payment.failed":
            await agenda_client_1.default.now("process failed payment", { event });
            logs_utils_1.logger.warn("Enqueued payment.failed event %s to Agenda", event);
            break;
        default:
            logs_utils_1.logger.warn("Unhandled webhook event type: %s for event %s", type, event);
            break;
    }
};
exports.handlePaymentWebhookService = handlePaymentWebhookService;
