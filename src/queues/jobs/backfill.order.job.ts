import { NOT_FOUND } from "@/constants/httpStatusCode";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import OrderRepository from "@/modules/orders/repository/order.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import OrderService from "@/modules/orders/services/orders.services";
import { SubscriptionStatus } from "@/modules/orders/types/orders.types";
import agenda from "@/queues/agenda.client";
import appAssert from "@/utils/appAssert.utils";
import { Job } from "agenda";
import { DateTime } from "luxon";

const subscriptionRepository = new SubscriptionRepository();
const orderRepository = new OrderRepository();
const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();
const kitchenStockRepository = new KitchenStockRepository();

const mealPlanService = new MealPlanService(
  mealPlanRepository,
  weeklyMenuRepository
);
const orderService = new OrderService(
  orderRepository,
  subscriptionRepository,
  mealPlanService,
  kitchenStockRepository
);

export type BackFillOrdersAttrTypes = {
  mealPlanId: string;
  weekStartISO: string;
};

agenda.define(
  "backfill missing orders",
  { concurrency: 5 },
  async (job: Job) => {
    const { mealPlanId, weekStartISO } = job.attrs
      .data as BackFillOrdersAttrTypes;

    const weekStart = DateTime.fromISO(weekStartISO, { zone: "Asia/Manila" });
    appAssert(
      weekStart.isValid,
      NOT_FOUND,
      `Invalid weekStartISO: ${weekStartISO}`
    );

    const weekEnd = weekStart.plus({ days: 4 }).toISODate();
    appAssert(
      weekEnd !== null,
      NOT_FOUND,
      `Failed to compute weekEnd from weekStartISO: ${weekStartISO}`
    );

    const subscriptionFilter = {
      mealPlanId,
      subscriptionStatus: SubscriptionStatus.Active,
      startDate: { $lte: weekEnd },
      endDate: { $gte: weekStart.toISODate() },
    };

    const subscriptionOptions = {
      lean: true,
    };

    const subscription = await subscriptionRepository.findAllDataInCollection({
      filter: subscriptionFilter,
      options: subscriptionOptions,
    });

    for (const sub of subscription) {
      // For each deliveryDate in the subscription within week
      const dates: string[] = (sub.deliveryDates ?? []).filter(
        (d: string) => d >= weekStart.toISODate() && d <= weekEnd
      );

      for (const deliveryDate of dates) {
        const existing = await orderRepository.findOne({
          filter: { subscriptionId: sub._id, deliveryDate },
          options: { lean: true },
        } as any);

        if (existing) continue;

        // Re-run order creation for just this date (no session here; or wrap with BaseService.withTransaction if needed)
        await orderService.createOrdersService({
          subscriptionData: sub as any,
          saleTransactionData: {
            _id: sub.saleTransactionId,
            paymentIntentId: "backfill",
          } as any,
          sessionData: { metadata: {}, line_items: [] } as any,
          session: null as any,
        });
        // CreateOrdersService will skip if menu missing; otherwise it will create the order
      }
    }
  }
);
