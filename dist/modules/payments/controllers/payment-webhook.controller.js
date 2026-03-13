"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentWebhookController = void 0;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../../../config/env");
const paymongo_client_1 = __importDefault(require("../../../config/api/paymongo-client"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const agenda_client_1 = __importDefault(require("../../../queues/agenda.client"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const security_logger_1 = require("../../../utils/security-logger");
const utils_1 = require("../../../utils/utils");
exports.paymentWebhookController = (0, catchError_utils_1.default)(async (req, res) => {
    const signature_header = (req.headers["paymongo-signature"] || "");
    const rawBody = req.body;
    (0, appAssert_utils_1.default)(signature_header && rawBody, httpStatusCode_1.BAD_REQUEST, "Missing signature or Body", "MISSING_SIGNATURE_OR_HEADER" /* AppErrorCode.MISSINGSIGNATUREANDBODY */);
    const signature_parts = (0, utils_1.parseSignatureHeader)(signature_header);
    const t = signature_parts.t;
    const signature = signature_parts.li || signature_parts.te;
    (0, appAssert_utils_1.default)(t && signature, httpStatusCode_1.BAD_REQUEST, "Invalid Signature Header.", "SIGNATURE_INVALID" /* AppErrorCode.SIGNATUREINVALID */);
    const payload = `${t}.${rawBody.toString("utf-8")}`;
    const computed = crypto_1.default
        .createHmac("sha256", env_1.PAYMONGO_WEBHOOK_SECRET_KEY)
        .update(payload)
        .digest("hex");
    const isValid = crypto_1.default.timingSafeEqual(Buffer.from(computed, "utf-8"), Buffer.from(signature, "utf-8"));
    if (!isValid) {
        (0, security_logger_1.logWebhookFailure)("HMAC mismatch", req.ip);
        return res.status(400).send("Invalid Signature");
    }
    res.status(httpStatusCode_1.OK).send("OK");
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
                        const response = await paymongo_client_1.default.get(`/checkout_sessions/${checkoutSessionId}`);
                        const fetchedAttributes = response.data?.data?.attributes;
                        if (fetchedAttributes?.metadata) {
                            sessionData = fetchedAttributes;
                            logs_utils_1.logger.info("Re-fetched checkout session %s — metadata present", checkoutSessionId);
                        }
                        else {
                            logs_utils_1.logger.warn("Re-fetched checkout session %s but metadata is still missing", checkoutSessionId);
                        }
                    }
                    catch (fetchError) {
                        logs_utils_1.logger.error("Failed to re-fetch checkout session %s: %s", checkoutSessionId, fetchError?.message ?? fetchError);
                    }
                }
                else {
                    logs_utils_1.logger.warn("No checkout session ID found in webhook event %s — cannot re-fetch metadata", paymentEventId);
                }
                await agenda_client_1.default.now("process payment webhook", {
                    sessionData,
                    paymentEventId,
                    paymentId,
                });
                logs_utils_1.logger.info("Enqueued payment.paid event for session %s to Agenda", checkoutSessionId);
                break;
            }
            case "payment.failed": {
                const failedAttributes = event?.data?.attributes?.data?.attributes ?? {};
                const lastPaymentError = failedAttributes?.last_payment_error ?? {};
                await agenda_client_1.default.now("process failed payment", {
                    paymentEventId,
                    paymentId: event?.data?.attributes?.data?.id ?? paymentId,
                    failedCode: lastPaymentError?.code ?? failedAttributes?.status ?? "unknown",
                    failedMessage: lastPaymentError?.message ??
                        lastPaymentError?.detail ??
                        "Payment failed",
                    customerEmail: failedAttributes?.billing?.email ?? null,
                    customerName: failedAttributes?.billing?.name ?? null,
                    amount: failedAttributes?.amount ?? null,
                    currency: failedAttributes?.currency ?? "PHP",
                    weekStart: failedAttributes?.metadata?.startDate ?? null,
                });
                logs_utils_1.logger.info("Enqueued payment.failed event %s to Agenda", paymentEventId);
                break;
            }
            case "checkout_session.payment.expired":
            case "checkout_session.payment.failed": {
                // Re-fetch checkout session to get metadata with startDate
                let expiredWeekStart = null;
                const expiredSessionId = event?.data?.attributes?.data?.id;
                if (expiredSessionId) {
                    try {
                        const response = await paymongo_client_1.default.get(`/checkout_sessions/${expiredSessionId}`);
                        expiredWeekStart =
                            response.data?.data?.attributes?.metadata?.startDate ?? null;
                    }
                    catch (fetchError) {
                        logs_utils_1.logger.error("Failed to re-fetch expired checkout session %s: %s", expiredSessionId, fetchError?.message ?? fetchError);
                    }
                }
                await agenda_client_1.default.now("process failed payment", {
                    paymentEventId,
                    failedCode: type === "checkout_session.payment.expired" ? "expired" : "failed",
                    failedMessage: type === "checkout_session.payment.expired"
                        ? "Checkout session expired"
                        : "Checkout session payment failed",
                    weekStart: expiredWeekStart,
                });
                logs_utils_1.logger.info("Enqueued %s event %s to Agenda", type, paymentEventId);
                break;
            }
            default:
                logs_utils_1.logger.warn("Unhandled webhook event type: %s for event %s", type, paymentIntent);
                break;
        }
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to enqueue webhook: %s", error?.message ?? error);
    }
});
