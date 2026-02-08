"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymongoRefundController = exports.createCheckoutSessionController = void 0;
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const payment_schema_1 = require("../payment.schema");
const payment_services_1 = require("../services/payment.services");
exports.createCheckoutSessionController = (0, catchError_utils_1.default)(async (req, res) => {
    const request_data = payment_schema_1.CreateSessionSchema.parse(req.body);
    const checkout_session_result = await (0, payment_services_1.createPaymongoCheckoutSessionService)(request_data);
    (0, appAssert_utils_1.default)(checkout_session_result, httpStatusCode_1.BAD_REQUEST, "Checkout Session Not Created");
    return res.status(httpStatusCode_1.CREATED).json(checkout_session_result);
});
exports.createPaymongoRefundController = (0, catchError_utils_1.default)(async (req, res) => {
    const request_data = req.body;
    const refund_result = await (0, payment_services_1.createPaymongoRefundService)(request_data);
    (0, appAssert_utils_1.default)(refund_result, httpStatusCode_1.BAD_REQUEST, "Refund unsuccessfull");
    return res.status(httpStatusCode_1.CREATED).json(refund_result);
});
