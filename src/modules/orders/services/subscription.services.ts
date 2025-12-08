import { computeEndDateISO } from "../../../utils/date.utils";
import { SubscriptionRepository } from "../repository/subscription.repository";
import {
  CreateSubscriptionParams,
  SubscriptionStatus,
} from "../types/orders.types";

//TODO: Fix the start date and end date
export const CreateSubscriptionService = async ({
  metaData,
  saleTransactionData,
  session,
}: CreateSubscriptionParams) => {
  const startDate = metaData.startDate ?? new Date().toISOString().slice(0, 10);
  const days = Number(metaData.days ?? 1);
  const endDate = computeEndDateISO(startDate, days);

  const filter = { saleTransactionId: saleTransactionData._id };
  const update = {
    $set: {
      userId: metaData.userId,
      mealPlanId: metaData.mealPlanId,
      mealPlanName: metaData.mealPlanName,
      mealsPerDay: metaData.mealsPerDay,
      calories: metaData.calories,
      quantity: metaData.quantity,
      startDate,
      endDate,
      daysOccurences: days,
      deliveryWindow: metaData.deliveryWindow,
      deliveryType: metaData.deliveryType,
      subscriptionStatus: SubscriptionStatus.Active,
    },
    $setOnInsert: {
      createdFrom: "checkout_webhook",
    },
  };

  const subscription = SubscriptionRepository.upsertSubscription(
    filter,
    update,
    session
  );

  return subscription;
};
