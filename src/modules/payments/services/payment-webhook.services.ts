import agenda from "../../../queues/agenda.client";
import { logger } from "../../../utils/logs.utils";

export const handlePaymentWebhookService = async (
  type: string,
  event: any
) => {
  switch (type) {
    case "checkout_session.payment.paid":
      await agenda.now("process payment webhook", { event });
      logger.info("Enqueued payment.paid event %s to Agenda", event);
      break;

    case "checkout_session.payment.expired":
    case "checkout_session.payment.failed":
      await agenda.now("process failed payment", { event });
      logger.warn("Enqueued payment.failed event %s to Agenda", event);
      break;

    default:
      logger.warn(
        "Unhandled webhook event type: %s for event %s",
        type,
        event
      );
      break;
  }
};
