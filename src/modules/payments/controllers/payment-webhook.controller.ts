import crypto from "crypto";
import { PAYMONGO_WEBHOOK_SECRET_KEY } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import { BAD_REQUEST, OK } from "../../../constants/httpStatusCode";
import agenda from "../../../queues/payment.queue";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import { parseSignatureHeader } from "../../../utils/utils";

export const paymentWebhookController = catchErrors(async (req, res) => {
  //get signature header
  const signature_header = (req.headers["paymongo-signature"] || "") as string;
  const rawBody = req.body as Buffer;
  appAssert(
    signature_header && rawBody,
    BAD_REQUEST,
    "Missing signature or Body",
    AppErrorCode.MISSINGSIGNATUREANDBODY
  );

  //parse signature header
  const signature_parts = parseSignatureHeader(signature_header);
  const t = signature_parts.t;
  const signature = signature_parts.li || signature_parts.te;
  appAssert(
    t && signature,
    BAD_REQUEST,
    "Invalid Signature Header.",
    AppErrorCode.SIGNATUREINVALID
  );

  const payload = `${t}.${rawBody.toString("utf-8")}`;
  const computed = crypto
    .createHmac("sha256", PAYMONGO_WEBHOOK_SECRET_KEY)
    .update(payload)
    .digest("hex");

  if (computed !== signature) {
    return res.status(400).send("Invalid Signature");
  }

  //response immediately with 200
  res.status(OK).send("OK");

  //use the agenda job
  const event = JSON.parse(rawBody.toString("utf-8"));
  const type = event?.data?.attributes?.type;
  const sessionData = event?.data?.attributes?.data?.attributes;

  try {
    if (type === "checkout_session.payment.paid" && sessionData) {
      const paymentId = sessionData.payment_intent.id;

      await agenda.now("process payment webhook", { paymentId });

      console.log("Type: ", type)

      logger.info(
        "Enqueued webhook event %s to Agenda",
        event?.data?.attributes?.data?.attributes?.payment_intent?.id
      );
    }
  } catch (error: any) {
    logger.error(
      "Failed to enqueue webhook: %s",
      (error as Error)?.message ?? error
    );
  }
});
