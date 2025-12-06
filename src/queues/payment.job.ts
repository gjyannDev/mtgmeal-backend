import { Job } from "agenda";
import { NOT_FOUND } from "../constants/httpStatusCode";
import { AgendaJobParams } from "../modules/payments/types/payment.types";
import { SaveSaleTransaction } from "../modules/sales/repository/sales.repository";
import appAssert from "../utils/appAssert.utils";
import { logger } from "../utils/logs.utils";
import agenda from "./payment.queue";
import { PaymentWebhookJob } from "../modules/sales/types/sales.types";

agenda.define(
  "process payment webhook",
  { concurrency: 10 },
  async (job: Job) => {
    const event = job.attrs.data as PaymentWebhookJob;
    if (!event) return;

    try {
      //Save sale transaction to database
      const { transaction, created } = await SaveSaleTransaction(event);
      logger.info(
        "Processed job for paymentIntent=%s created=%s",
        transaction?.paymentIntentId,
        created
      );
    } catch (error: any) {
      logger.error("Failed to process job: %s", error?.message ?? error);
    }
  }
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
  }
);
