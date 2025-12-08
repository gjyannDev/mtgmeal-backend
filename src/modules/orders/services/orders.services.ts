import { DateTime } from "luxon";
import { computeDeliveryDates } from "../../../utils/date.utils";
import { splitIntegerEven } from "../../../utils/utils";
import { OrderRepository } from "../repository/order.repository";
import { CreateOrderParams, OrderStatus } from "../types/orders.types";

//TODO: Fix the start date and end date
export const CreateOrdersService = async ({
  subscriptionData,
  saleTransactionData,
  sessionData,
  session,
}: CreateOrderParams) => {
  const metaData = sessionData.metadata;
  const lineItems = sessionData.line_items;

  const orders: any[] = [];

  // Dates
  const days = Number(subscriptionData.daysOccurences ?? 1);
  const deliveryDates: string[] = subscriptionData.deliveryDates

  //Meal plan pricing details
  const unitPrice = Number(
    metaData.unitPrice ?? saleTransactionData.amount ?? 0
  );
  const mealsPerDay = Number(
    metaData.mealsPerDay ?? subscriptionData.mealsPerday ?? 1
  );
  const quantity = Number(metaData.quantity ?? subscriptionData.quantity ?? 1);

  // delivery fee line item in the stripe/pay provider session (fallback to 0)
  const deliveryFee =
    lineItems.find((li: any) => /delivery/i.test(String(li.name ?? "")))
      ?.amount ?? 0;
  const totalDeliveryFee = Number(deliveryFee ?? 0);

  // Compute total meal amount (saleTransactionData.amount may include delivery fees)
  const totalPaid = Number(saleTransactionData.amount ?? 0);
  // If meta unitPrice exists and mealsPerDay etc, we prefer to compute expected totalMealAmount.
  const totalMealAmount =
    metaData.unitPrice && metaData.mealsPerDay
      ? unitPrice * mealsPerDay * quantity * days
      : Math.max(0, totalPaid - totalDeliveryFee);

  // Distribute meal amount across days (integer cents/units)
  const mealPerDayParts = splitIntegerEven(Math.round(totalMealAmount), days);

  // Distribute delivery fee across days
  const deliveryPerDayParts = splitIntegerEven(
    Math.round(totalDeliveryFee),
    days
  );

  for (let i = 0; i < deliveryDates.length; i++) {
    const deliveryDate = deliveryDates[i];

    const perDayMealAmount = mealPerDayParts[i] ?? 0;
    const perDayDeliveryAmount = deliveryPerDayParts[i] ?? 0;

    const perDayAmount = perDayMealAmount + perDayDeliveryAmount;

    const filter = { subscriptionId: subscriptionData._id, deliveryDate };

    const update = {
      $set: {
        userId: subscriptionData.userId,
        subscriptionId: subscriptionData._id,
        saleTransactionId: saleTransactionData._id,
        mealPlanName: subscriptionData.mealPlanName,
        deliveryDate,
        deliveryWindow: subscriptionData.deliveryWindow,
        deliveryType: subscriptionData.deliveryType,
        orderStatus: OrderStatus.Scheduled,
        amount: perDayAmount,
        paymentIntentId: saleTransactionData.paymentIntentId,
      },
      $setOnInsert: {
        createdFrom: "checkout_webhook",
      },
    };

    const order = await OrderRepository.createOrders(filter, update, session);

    orders.push(order);
  }

  return orders;
};
