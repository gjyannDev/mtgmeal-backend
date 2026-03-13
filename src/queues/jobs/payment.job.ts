import { Job } from "agenda";
import { NOT_FOUND } from "../../constants/httpStatusCode";
import { handleCheckoutProcessPaid } from "../../modules/orders/orchestrator/checkout.orchestrator";
import { handleProcessFailedPayment } from "../../modules/orders/orchestrator/checkout.orchestrator";
import { releaseWeeklySlot } from "../../modules/orders/services/weekly-slot.services";
import { FailedPaymentJob } from "../../modules/payments/types/payment.types";
import { PaymentWebhookJob } from "../../modules/sales/types/sales.types";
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

      // Mark job as failed so Agenda can retry it
      job.fail(error?.message ?? "Unknown error processing payment webhook");
      await job.save();
      throw error;
    }
  },
);

agenda.define(
  "process failed payment",
  { concurrency: 10 },
  async (job: Job) => {
    const event = job.attrs.data as FailedPaymentJob;

    if (!event) return;

    try {
      await handleProcessFailedPayment(event);

      // Release the reserved weekly slot if weekStart is present
      if (event.weekStart) {
        await releaseWeeklySlot(event.weekStart);
      }
    } catch (error: any) {
      logger.error(
        "Failed to process failed payment job: %s",
        error?.message ?? error,
      );

      job.fail(error?.message ?? "Unknown error processing failed payment");
      await job.save();
      throw error;
    }
  },
);
