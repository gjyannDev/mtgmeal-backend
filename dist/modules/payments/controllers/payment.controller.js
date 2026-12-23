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
const app_settings_model_1 = __importDefault(require("../../user/models/app-settings.model"));
const weekly_slot_services_1 = require("../../orders/services/weekly-slot.services");
const logs_utils_1 = require("../../../utils/logs.utils");
exports.createCheckoutSessionController = (0, catchError_utils_1.default)(async (req, res) => {
    const request_data = payment_schema_1.CreateSessionSchema.parse(req.body);
    // The order always belongs to the logged-in user, whatever the client sent
    request_data.metaData.userId = req.userId.toString();
    const weekStart = request_data.metaData.startDate;
    // Fetch max subscriptions per week from app settings
    const settings = await app_settings_model_1.default.findOne({}).lean();
    const maxPerWeek = settings?.subscriptionSettings?.maxActiveSubscriptionsPerWeek ?? 500;
    const allowNew = settings?.subscriptionSettings?.allowNewSubscriptions ?? true;
    (0, appAssert_utils_1.default)(allowNew, httpStatusCode_1.BAD_REQUEST, "New subscriptions are currently not available. Please check back later.");
    // Check prices before reserving, so a rejected request never holds a slot
    const pricing = await (0, payment_services_1.buildCheckoutPricing)(request_data.metaData);
    // Atomically reserve a slot — rejects if week is full
    const reserved = await (0, weekly_slot_services_1.reserveWeeklySlot)(weekStart, maxPerWeek);
    (0, appAssert_utils_1.default)(reserved, httpStatusCode_1.BAD_REQUEST, `The week of ${weekStart} is fully booked. Please select a different start date.`);
    try {
        const checkout_session_result = await (0, payment_services_1.createPaymongoCheckoutSessionService)(request_data, pricing);
        (0, appAssert_utils_1.default)(checkout_session_result, httpStatusCode_1.BAD_REQUEST, "Checkout Session Not Created");
        return res.status(httpStatusCode_1.CREATED).json(checkout_session_result);
    }
    catch (error) {
        // PayMongo call failed — release the reserved slot
        await (0, weekly_slot_services_1.releaseWeeklySlot)(weekStart);
        logs_utils_1.logger.error("Released slot for %s after PayMongo session creation failed", weekStart);
        throw error;
    }
});
exports.createPaymongoRefundController = (0, catchError_utils_1.default)(async (req, res) => {
    const request_data = req.body;
    const refund_result = await (0, payment_services_1.createPaymongoRefundService)(request_data);
    (0, appAssert_utils_1.default)(refund_result, httpStatusCode_1.BAD_REQUEST, "Refund unsuccessfull");
    return res.status(httpStatusCode_1.CREATED).json(refund_result);
});
