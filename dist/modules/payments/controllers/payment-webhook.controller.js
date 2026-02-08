"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentWebhookController = void 0;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../../../config/env");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const agenda_client_1 = __importDefault(require("../../../queues/agenda.client"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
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
    if (computed !== signature) {
        return res.status(400).send("Invalid Signature");
    }
    res.status(httpStatusCode_1.OK).send("OK");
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
                await agenda_client_1.default.now("process payment webhook", {
                    sessionData,
                    paymentEventId,
                    paymentId,
                });
                logs_utils_1.logger.info("Enqueued payment.paid event %s to Agenda", sessionData);
                break;
            default:
                logs_utils_1.logger.warn("Unhandled webhook event type: %s for event %s", type, paymentIntent);
                break;
        }
    }
    catch (error) {
        logs_utils_1.logger.error("Failed to enqueue webhook: %s", error?.message ?? error);
    }
});
