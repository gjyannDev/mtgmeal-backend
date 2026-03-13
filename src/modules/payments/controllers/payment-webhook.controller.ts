import crypto from "crypto";
import { PAYMONGO_WEBHOOK_SECRET_KEY } from "../../../config/env";
import paymongoClient from "../../../config/api/paymongo-client";
import AppErrorCode from "../../../constants/appErrorCode";
import { BAD_REQUEST, OK } from "../../../constants/httpStatusCode";
import agenda from "../../../queues/agenda.client";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import { logWebhookFailure } from "../../../utils/security-logger";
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

  const isValid = crypto.timingSafeEqual(
    Buffer.from(computed, "utf-8"),
    Buffer.from(signature, "utf-8"),
  );

  if (!isValid) {
    logWebhookFailure("HMAC mismatch", req.ip);
    return res.status(400).send("Invalid Signature");
  }

  res.status(OK).send("OK");

  const event = JSON.parse(rawBody.toString("utf-8"));
  const type = event?.data?.attributes?.type;
  const paymentEventId = event?.data?.id;
  const webhookSessionData = event?.data?.attributes?.data?.attributes;
  const checkoutSessionId = event?.data?.attributes?.data?.id;
  const paymentIntent = webhookSessionData?.payment_intent;
  const payments = webhookSessionData?.payments || [];
  const paymentId = payments[0]?.id;

  try {
    switch (type) {
      case "checkout_session.payment.paid": {
        // PayMongo webhook event payload does NOT include metadata.
        // Re-fetch the full checkout session from PayMongo API to retrieve it.
        let sessionData = webhookSessionData;

        if (checkoutSessionId) {
          try {
            const response = await paymongoClient.get(
              `/checkout_sessions/${checkoutSessionId}`,
            );
            const fetchedAttributes = response.data?.data?.attributes;

            if (fetchedAttributes?.metadata) {
              sessionData = fetchedAttributes;
              logger.info(
                "Re-fetched checkout session %s — metadata present",
                checkoutSessionId,
              );
            } else {
              logger.warn(
                "Re-fetched checkout session %s but metadata is still missing",
                checkoutSessionId,
              );
            }
          } catch (fetchError: any) {
            logger.error(
              "Failed to re-fetch checkout session %s: %s",
              checkoutSessionId,
              fetchError?.message ?? fetchError,
            );
          }
        } else {
          logger.warn(
            "No checkout session ID found in webhook event %s — cannot re-fetch metadata",
            paymentEventId,
          );
        }

        await agenda.now("process payment webhook", {
          sessionData,
          paymentEventId,
          paymentId,
        });
        logger.info(
          "Enqueued payment.paid event for session %s to Agenda",
          checkoutSessionId,
        );
        break;
      }

      case "payment.failed": {
        const failedAttributes =
          event?.data?.attributes?.data?.attributes ?? {};
        const lastPaymentError = failedAttributes?.last_payment_error ?? {};

        await agenda.now("process failed payment", {
          paymentEventId,
          paymentId: event?.data?.attributes?.data?.id ?? paymentId,
          failedCode:
            lastPaymentError?.code ?? failedAttributes?.status ?? "unknown",
          failedMessage:
            lastPaymentError?.message ??
            lastPaymentError?.detail ??
            "Payment failed",
          customerEmail: failedAttributes?.billing?.email ?? null,
          customerName: failedAttributes?.billing?.name ?? null,
          amount: failedAttributes?.amount ?? null,
          currency: failedAttributes?.currency ?? "PHP",
          weekStart: failedAttributes?.metadata?.startDate ?? null,
        });
        logger.info(
          "Enqueued payment.failed event %s to Agenda",
          paymentEventId,
        );
        break;
      }

      case "checkout_session.payment.expired":
      case "checkout_session.payment.failed": {
        // Re-fetch checkout session to get metadata with startDate
        let expiredWeekStart: string | null = null;
        const expiredSessionId = event?.data?.attributes?.data?.id;

        if (expiredSessionId) {
          try {
            const response = await paymongoClient.get(
              `/checkout_sessions/${expiredSessionId}`,
            );
            expiredWeekStart =
              response.data?.data?.attributes?.metadata?.startDate ?? null;
          } catch (fetchError: any) {
            logger.error(
              "Failed to re-fetch expired checkout session %s: %s",
              expiredSessionId,
              fetchError?.message ?? fetchError,
            );
          }
        }

        await agenda.now("process failed payment", {
          paymentEventId,
          failedCode:
            type === "checkout_session.payment.expired" ? "expired" : "failed",
          failedMessage:
            type === "checkout_session.payment.expired"
              ? "Checkout session expired"
              : "Checkout session payment failed",
          weekStart: expiredWeekStart,
        });
        logger.info("Enqueued %s event %s to Agenda", type, paymentEventId);
        break;
      }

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
