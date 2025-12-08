import { addDaysISO } from "../../../utils/date.utils";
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

  const orders = [];

  const startDate = metaData.startDate ?? new Date().toISOString().slice(0, 10);
  const days = subscriptionData.daysOccurences;
  const unitPrice = Number(metaData.unitPrice ?? saleTransactionData.amount);
  const deliveryFee =
    lineItems.find((li: any) => /delivery/i.test(li.name))?.amount ?? 0;
  const totalDeliveryFee = Number(deliveryFee ?? 0);

  for (let i = 0; i < days; i++) {
    const deliveryDate = addDaysISO(startDate, i);
    const perDayAmount =
      metaData.unitPrice && metaData.mealsPerDay
        ? metaData.unitPrice * metaData.mealsPerDay * (metaData.quantity ?? 1)
        : Math.round((saleTransactionData.amount - totalDeliveryFee) / days);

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
