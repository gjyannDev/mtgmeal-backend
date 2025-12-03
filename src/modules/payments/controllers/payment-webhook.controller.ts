import crypto, { sign } from "crypto";
import { PAYMONGO_WEBHOOK_SECRET_KEY } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import { BAD_REQUEST } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { PayMongoWebhook } from "../types/payment.types";

export const paymentWebhookController = catchErrors(async (req, res) => {
  const signature = (req.headers["paymongo-signature"] || "") as string;
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(JSON.stringify(req.body));

  const computed = crypto
    .createHmac("sha256", PAYMONGO_WEBHOOK_SECRET_KEY)
    .update(rawBody)
    .digest("hex");
  appAssert(
    computed !== signature,
    BAD_REQUEST,
    "Invalid Signature",
    AppErrorCode.SIGNATUREINVALID
  );

  const event: PayMongoWebhook = JSON.parse(rawBody.toString("utf-8"));
  console.log("Webhook received:", JSON.stringify(event, null, 2));

  const type = event?.data?.attributes?.type;
  const sessionData = event?.data?.attributes?.data?.attributes;

  if (type === "checkout_session.payment.paid" && sessionData) {
    console.log("type: ", type);
  } else {
    console.log(type);
  }
});
