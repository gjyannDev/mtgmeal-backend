import paymongoClient, {
  paymongoRefundClient,
} from "../../../config/api/paymongo-client";
import { APP_ORIGIN } from "../../../config/env";
import {
  CreateRefundValueTypes,
  CreateSessionValueTypes,
  PaymongoCreateSessionAttributes,
  PaymongoRefundAttributes,
  PaymongoRefundResponse,
} from "../payment.schema";

const cancelUrl = `${APP_ORIGIN}/checkout/cancel`;
const successUrl = `${APP_ORIGIN}/checkout/success`;

export const createPaymongoCheckoutSessionService = async (
  paymentData: CreateSessionValueTypes,
) => {
  const { billing, lineItems, metaData } = paymentData;

  const address_data = {
    city: billing.address.city,
    country: billing.address.country,
    line1: billing.address.line1,
    line2: billing.address.line2,
    postal_code: billing.address.postal_code,
    state: billing.address.state,
  };

  const attributes_data: PaymongoCreateSessionAttributes = {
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

  const create_checkout_session = await paymongoClient.post(
    "/checkout_sessions",
    attributes_data,
  );

  return create_checkout_session.data;
};

export const createPaymongoRefundService = async (
  refundData: CreateRefundValueTypes,
): Promise<PaymongoRefundResponse> => {
  const { paymentId, amount, reason, notes, metadata } = refundData;

  const attributes_data: PaymongoRefundAttributes = {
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
    const create_refund = await paymongoRefundClient.post(
      `/refunds`,
      attributes_data,
    );
    return create_refund.data;
  } catch (error: any) {
    console.error("Paymongo refund error details:", {
      status: error.response?.status,
      statusText: error.response?.statusText,
      errors: error.response?.data?.errors,
      data: error.response?.data,
    });

    throw error;
  }
};
