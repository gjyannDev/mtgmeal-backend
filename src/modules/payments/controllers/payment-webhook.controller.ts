import crypto from "crypto";
import { PAYMONGO_WEBHOOK_SECRET_KEY } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import { BAD_REQUEST, OK } from "../../../constants/httpStatusCode";
import agenda from "../../../queues/agenda.client";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import { parseSignatureHeader } from "../../../utils/utils";

export const paymentWebhookController = catchErrors(async (req, res) => {
  const signature_header = (req.headers["paymongo-signature"] || "") as string;
  const rawBody = req.body as Buffer;
  appAssert(
    signature_header && rawBody,
    BAD_REQUEST,
    "Missing signature or Body",
    AppErrorCode.MISSINGSIGNATUREANDBODY,
  );

  const signature_parts = parseSignatureHeader(signature_header);
  const t = signature_parts.t;
  const signature = signature_parts.li || signature_parts.te;
  appAssert(
    t && signature,
    BAD_REQUEST,
    "Invalid Signature Header.",
    AppErrorCode.SIGNATUREINVALID,
  );

  const payload = `${t}.${rawBody.toString("utf-8")}`;
  const computed = crypto
    .createHmac("sha256", PAYMONGO_WEBHOOK_SECRET_KEY)
    .update(payload)
    .digest("hex");

  if (computed !== signature) {
    return res.status(400).send("Invalid Signature");
  }

  res.status(OK).send("OK");

  const event = JSON.parse(rawBody.toString("utf-8"));
  const type = event?.data?.attributes?.type;
  const paymentEventId = event?.data?.id;
  const sessionData = event?.data?.attributes?.data?.attributes;
  const paymentIntent = sessionData.payment_intent;
  const payments = sessionData?.payments || [];
  const paymentId = payments[0]?.id;

  try {
    switch (type) {
      case "checkout_session.payment.paid":
        await agenda.now("process payment webhook", {
          sessionData,
          paymentEventId,
          paymentId,
        });
        logger.info("Enqueued payment.paid event %s to Agenda", sessionData);
        break;

      default:
        logger.warn(
          "Unhandled webhook event type: %s for event %s",
          type,
          paymentIntent,
        );
        break;
    }
  } catch (error: any) {
    logger.error(
      "Failed to enqueue webhook: %s",
      (error as Error)?.message ?? error,
    );
  }
});
