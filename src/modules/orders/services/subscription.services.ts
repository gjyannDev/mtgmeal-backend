import { DateTime } from "luxon";
import {
  checkDateMondayISO,
  computeDeliveryDates,
  computeEndDateISO,
} from "../../../utils/date.utils";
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
  const rawStartDate =
    metaData.startDate ?? DateTime.now().setZone("Asia/Manila").toISODate();
  const startDate = checkDateMondayISO(rawStartDate, false);

  const days = Number(metaData.days ?? 1);
  const endDate = computeEndDateISO(startDate, days);

  const deliveryDates = computeDeliveryDates(
    startDate,
    metaData.deliveryWindow,
    endDate
  );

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
      deliveryDates,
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
