import { splitIntegerEven } from "../../../utils/utils";
import { OrderRepository } from "../repository/order.repository";
import { CreateOrderParams, OrderStatus } from "../types/orders.types";

//TODO: Fixed the delivery date and kitchen date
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
  const deliveryDates: string[] = subscriptionData.deliveryDates;
  const kitchenDates: string[] = subscriptionData.kitchenDates;
  const days = deliveryDates.length;

  //TODO: Re check the computation of amount per day
  //Meal plan pricing details
  const unitPrice = Math.round(metaData.unitPrice);

  const mealsPerDay = Number(
    metaData.mealsPerDay ?? subscriptionData.mealsPerday ?? 1
  );
  const quantity = Number(metaData.quantity ?? subscriptionData.quantity ?? 1);

  const deliveryFee =
    lineItems.find((li: any) => /delivery/i.test(String(li.name ?? "")))
      ?.amount ?? 0;
  const totalDeliveryFee = Math.round(Number(deliveryFee ?? 0));

  const totalPaid = Math.round(Number(saleTransactionData.amount ?? 0));
  const totalMealAmount =
    unitPrice && mealsPerDay
      ? unitPrice * mealsPerDay * quantity * days
      : Math.max(0, totalPaid - totalDeliveryFee);

  const mealPerDayParts = splitIntegerEven(totalMealAmount, days);
  const deliveryPerDayParts = splitIntegerEven(totalDeliveryFee, days);

  for (let i = 0; i < deliveryDates.length; i++) {
    const deliveryDate = deliveryDates[i];
    const kitchenDate = kitchenDates[i];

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
        deliveryArea: metaData.deliveryArea,
        orderStatus: OrderStatus.Scheduled,
        amount: perDayAmount,
        paymentIntentId: saleTransactionData.paymentIntentId,
        kitchenDate,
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
