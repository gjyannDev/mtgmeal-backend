import { Job } from "agenda";
import { NOT_FOUND } from "../constants/httpStatusCode";
import appAssert from "../utils/appAssert.utils";
import agenda from "./payment.queue";

export type AgendaJobParams = {
  paymentId: string;
};

agenda.define(
  "process payment webhook",
  { concurrency: 10 },
  async (job: Job) => {
    const { paymentId } = job.attrs.data as AgendaJobParams;
    appAssert(paymentId, NOT_FOUND, "Invalid Parameter");

    console.log("Job is working")
  }
);
