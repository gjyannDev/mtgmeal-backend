"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymongoRefundService = exports.createPaymongoCheckoutSessionService = exports.buildCheckoutPricing = void 0;
const paymongo_client_1 = __importStar(require("../../../config/api/paymongo-client"));
const env_1 = require("../../../config/env");
const mongoose_1 = __importDefault(require("mongoose"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const meal_plan_category_model_1 = __importDefault(require("../../meal-plans/models/meal-plan.category.model"));
const meal_plan_types_1 = require("../../meal-plans/types/meal.plan.types");
const delivery_area_model_1 = __importDefault(require("../../user/models/delivery-area.model"));
const cancelUrl = `${env_1.APP_ORIGIN}/checkout/cancel`;
const successUrl = `${env_1.APP_ORIGIN}/checkout/success`;
/**
 * Builds the line items PayMongo charges from database prices.
 * The lineItems sent by the client are never trusted.
 */
const buildCheckoutPricing = async (metaData) => {
    const plan = mongoose_1.default.isValidObjectId(metaData.mealPlanId)
        ? await meal_plan_category_model_1.default.findOne({
            _id: metaData.mealPlanId,
            status: meal_plan_types_1.MealPlanStatusEnum.Active,
        }).lean()
        : null;
    (0, appAssert_utils_1.default)(plan, httpStatusCode_1.BAD_REQUEST, "This meal plan is no longer available.");
    const isPriceValid = plan.options.some((option) => option.calories === metaData.calories &&
        option.mealsPerDay === metaData.mealsPerDay &&
        option.pricesPerBundle.some((bundle) => bundle.days === metaData.days && bundle.price === metaData.unitPrice));
    (0, appAssert_utils_1.default)(isPriceValid, httpStatusCode_1.BAD_REQUEST, "The price or options of this meal plan have changed. Please select the plan again.");
    const lineItems = [
        {
            name: plan.mealPlanName,
            description: `${metaData.calories} cal / ${metaData.days} days / ${metaData.deliveryWindow}`,
            amount: Math.round(metaData.unitPrice * 100), // centavos
            currency: "PHP",
            quantity: metaData.quantity,
        },
    ];
    if (metaData.deliveryType !== "store_pickup") {
        const area = await delivery_area_model_1.default.findOne({
            areaName: metaData.deliveryArea,
        }).lean();
        (0, appAssert_utils_1.default)(area, httpStatusCode_1.BAD_REQUEST, "Please select a valid delivery area.");
        if (area.deliveryFee > 0) {
            lineItems.push({
                name: "Delivery Fee",
                description: "Shipping cost",
                amount: Math.round(area.deliveryFee * metaData.days * 100),
                currency: "PHP",
                quantity: 1,
            });
        }
    }
    return { mealPlanName: plan.mealPlanName, lineItems };
};
exports.buildCheckoutPricing = buildCheckoutPricing;
const createPaymongoCheckoutSessionService = async (paymentData, { mealPlanName, lineItems }) => {
    const { billing, metaData } = paymentData;
    const address_data = {
        city: billing.address.city,
        country: billing.address.country,
        line1: billing.address.line1,
        line2: billing.address.line2,
        postal_code: billing.address.postal_code,
        state: billing.address.state,
    };
    const attributes_data = {
        data: {
            attributes: {
                billing: {
                    address: address_data,
                    email: billing.email,
                    name: billing.name,
                    phone: billing.phone,
                },
                line_items: lineItems,
                payment_method_types: ["gcash", "paymaya", "card", "qrph"],
                send_email_receipt: true, //When in production make sure it's true
                show_description: true,
                show_line_items: true,
                cancel_url: cancelUrl,
                description: "MTG Meal Plan Checkout",
                success_url: successUrl,
                metadata: {
                    addressId: metaData.addressId,
                    userId: metaData.userId,
                    mealPlanId: metaData.mealPlanId,
                    mealPlanName,
                    unitPrice: metaData.unitPrice,
                    mealsPerDay: metaData.mealsPerDay,
                    calories: metaData.calories,
                    quantity: metaData.quantity,
                    days: metaData.days,
                    deliveryWindow: metaData.deliveryWindow,
                    deliveryType: metaData.deliveryType,
                    label: metaData.label,
                    startDate: metaData.startDate,
                    address: address_data,
                    deliveryArea: metaData.deliveryArea,
                    customerNotes: metaData.customerNotes,
                },
            },
        },
    };
    const create_checkout_session = await paymongo_client_1.default.post("/checkout_sessions", attributes_data);
    return create_checkout_session.data;
};
exports.createPaymongoCheckoutSessionService = createPaymongoCheckoutSessionService;
const createPaymongoRefundService = async (refundData) => {
    const { paymentId, amount, reason, notes, metadata } = refundData;
    const attributes_data = {
        data: {
            attributes: {
                payment_id: paymentId,
                ...(amount && { amount }),
                ...(reason && { reason }),
                ...(notes && { notes }),
                ...(metadata && { metadata }),
            },
        },
    };
    try {
        const create_refund = await paymongo_client_1.paymongoRefundClient.post(`/refunds`, attributes_data);
        return create_refund.data;
    }
    catch (error) {
        console.error("Paymongo refund error details:", {
            status: error.response?.status,
            statusText: error.response?.statusText,
            errors: error.response?.data?.errors,
            data: error.response?.data,
        });
        throw error;
    }
};
exports.createPaymongoRefundService = createPaymongoRefundService;
