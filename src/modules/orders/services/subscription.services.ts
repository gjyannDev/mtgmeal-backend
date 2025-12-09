import { DateTime } from "luxon";
import { SubscriptionRepository } from "../repository/subscription.repository";
import {
  CreateSubscriptionParams,
  SubscriptionStatus,
} from "../types/orders.types";
import {
  checkDateMondayISO,
  computeDeliveryDatesWithKitchen,
  computeEndDateISO,
} from "../utils/date.orders.utils";

//TODO: Fixed the delivery date and kitchen date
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

  const deliveryKitchenDates = computeDeliveryDatesWithKitchen(
    startDate,
    metaData.deliveryWindow,
    endDate
  );

  const deliveryDates = deliveryKitchenDates.map((d) => d.deliveryDate);
  const kitchenDates = deliveryKitchenDates.map((d) => d.kitchenDate);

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
      kitchenDates,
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
