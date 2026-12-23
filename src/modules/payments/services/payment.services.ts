import paymongoClient, {
  paymongoRefundClient,
} from "../../../config/api/paymongo-client";
import { APP_ORIGIN } from "../../../config/env";
import mongoose from "mongoose";
import { BAD_REQUEST } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import MealPlanCategoryModel from "../../meal-plans/models/meal-plan.category.model";
import { MealPlanStatusEnum } from "../../meal-plans/types/meal.plan.types";
import DeliveryArea from "../../user/models/delivery-area.model";
import {
  CreateRefundValueTypes,
  CreateSessionValueTypes,
  MetaDataValueTypes,
  PaymongoCreateSessionAttributes,
  PaymongoRefundAttributes,
  PaymongoRefundResponse,
} from "../payment.schema";

const cancelUrl = `${APP_ORIGIN}/checkout/cancel`;
const successUrl = `${APP_ORIGIN}/checkout/success`;

type CheckoutLineItems = CreateSessionValueTypes["lineItems"];

/**
 * Builds the line items PayMongo charges from database prices.
 * The lineItems sent by the client are never trusted.
 */
export const buildCheckoutPricing = async (
  metaData: MetaDataValueTypes,
): Promise<{ mealPlanName: string; lineItems: CheckoutLineItems }> => {
  const plan = mongoose.isValidObjectId(metaData.mealPlanId)
    ? await MealPlanCategoryModel.findOne({
        _id: metaData.mealPlanId,
        status: MealPlanStatusEnum.Active,
      }).lean()
    : null;
  appAssert(plan, BAD_REQUEST, "This meal plan is no longer available.");

  const isPriceValid = plan.options.some(
    (option) =>
      option.calories === metaData.calories &&
      option.mealsPerDay === metaData.mealsPerDay &&
      option.pricesPerBundle.some(
        (bundle) =>
          bundle.days === metaData.days && bundle.price === metaData.unitPrice,
      ),
  );
  appAssert(
    isPriceValid,
    BAD_REQUEST,
    "The price or options of this meal plan have changed. Please select the plan again.",
  );

  const lineItems: CheckoutLineItems = [
    {
      name: plan.mealPlanName,
      description: `${metaData.calories} cal / ${metaData.days} days / ${metaData.deliveryWindow}`,
      amount: Math.round(metaData.unitPrice * 100), // centavos
      currency: "PHP",
      quantity: metaData.quantity,
    },
  ];

  if (metaData.deliveryType !== "store_pickup") {
    const area = await DeliveryArea.findOne({
      areaName: metaData.deliveryArea,
    }).lean();
    appAssert(area, BAD_REQUEST, "Please select a valid delivery area.");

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

export const createPaymongoCheckoutSessionService = async (
  paymentData: CreateSessionValueTypes,
  { mealPlanName, lineItems }: Awaited<ReturnType<typeof buildCheckoutPricing>>,
) => {
  const { billing, metaData } = paymentData;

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
