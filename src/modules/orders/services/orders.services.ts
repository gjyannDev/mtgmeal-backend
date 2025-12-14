import { DateTime } from "luxon";
import { ClientSession } from "mongoose";
import BaseService from "../../../shared/BaseService";
import { splitIntegerEven } from "../../../utils/utils";
import OrderRepository from "../repository/order.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import {
  CreateOrderParams,
  CreateSubscriptionParams,
  IOrderDocument,
  OrderStatus,
  SubscriptionStatus,
} from "../types/orders.types";
import {
  checkDateMondayISO,
  computeDeliveryDatesWithKitchen,
  computeEndDateISO,
} from "../utils/date.orders.utils";

export default class OrderService {
  private readonly orderBaseService = new BaseService<IOrderDocument>(
    new OrderRepository()
  );

  constructor(
    private readonly orderRepository = new OrderRepository(),
    private readonly subscriptionRepository = new SubscriptionRepository()
  ) {}

  CreateOrdersService = async ({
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
    const quantity = Number(
      metaData.quantity ?? subscriptionData.quantity ?? 1
    );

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

      const order = await this.orderRepository.updateOrCreateOrders(
        filter,
        update,
        session
      );

      orders.push(order);
    }

    return orders;
  };

  getTableOrdersData = async (
    filter: Record<string, any>,
    pageIndex = 0,
    pageSize = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 },
    options?: {
      select?: string | string[] | Record<string, 0 | 1>;
      populate?: any;
      session?: ClientSession;
      lean?: boolean;
    }
  ) => {
    return this.orderBaseService.findPaginatedData(
      filter,
      pageIndex,
      pageSize,
      sort,
      options
    );
  };

  CreateSubscriptionService = async ({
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

    const subscription =
      await this.subscriptionRepository.updateOrCreateSubscription(
        filter,
        update,
        session
      );

    return subscription;
  };
}
