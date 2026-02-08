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
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymongoRefundService = exports.createPaymongoCheckoutSessionService = void 0;
const paymongo_client_1 = __importStar(require("../../../config/api/paymongo-client"));
const env_1 = require("../../../config/env");
const cancelUrl = `${env_1.APP_ORIGIN}/checkout/cancel`;
const successUrl = `${env_1.APP_ORIGIN}/checkout/success`;
const createPaymongoCheckoutSessionService = async (paymentData) => {
    const { billing, lineItems, metaData } = paymentData;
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
                line_items: lineItems.map((item) => ({
                    name: item.name,
                    description: item.description,
                    amount: item.amount,
                    currency: item.currency,
                    quantity: item.quantity,
                })),
                payment_method_types: ["gcash", "paymaya", "card", "qrph"],
                send_email_receipt: false, //When in production make sure it's true
                show_description: true,
                show_line_items: true,
                cancel_url: cancelUrl,
                description: "MTG Meal Plan Checkout",
                success_url: successUrl,
                metadata: {
                    addressId: metaData.addressId,
                    userId: metaData.userId,
                    mealPlanId: metaData.mealPlanId,
                    mealPlanName: metaData.mealPlanName,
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
