import { Job } from "agenda";
import { NOT_FOUND } from "../../constants/httpStatusCode";
import { handleCheckoutProcessPaid } from "../../modules/orders/orchestrator/checkout.orchestrator";
import { AgendaJobParams } from "../../modules/payments/types/payment.types";
import { PaymentWebhookJob } from "../../modules/sales/types/sales.types";
import appAssert from "../../utils/appAssert.utils";
import { logger } from "../../utils/logs.utils";
import agenda from "../agenda.client";

agenda.define(
  "process payment webhook",
  { concurrency: 10 },
  async (job: Job) => {
    const event = job.attrs.data as PaymentWebhookJob;
    const session = event.sessionData;
    const paymentEventId = event.paymentEventId;
    const paymentId = event.paymentId;

    if (!event) return;

    if (!session?.metadata) {
      logger.warn(
        "Payment webhook job received session data with missing metadata (event: %s)",
        paymentEventId,
      );
    }

    try {
      await handleCheckoutProcessPaid({
        sessionData: session,
        paymentEventId,
        paymentId,
      });
    } catch (error: any) {
      logger.error("Failed to process job: %s", error?.message ?? error);
    }
  },
);

//TODO: Need to do something to make it work
agenda.define(
  "process failed payment",
  { concurrency: 10 },
  async (job: Job) => {
    const { paymentId } = job.attrs.data as AgendaJobParams;
    appAssert(paymentId, NOT_FOUND, "Invalid Parameter");

    console.log("Processing failed payment:", paymentId);

    // TODO: notify customer, retry logic, update DB status
  },
);
