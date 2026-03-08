import { NOT_FOUND } from "@/constants/httpStatusCode";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import { sseService } from "@/modules/notifications/config/sse.instance";
import OrderRepository from "@/modules/orders/repository/order.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import OrderService from "@/modules/orders/services/orders.services";
import { SubscriptionStatus } from "@/modules/orders/types/orders.types";
import { SalesRepository } from "@/modules/sales/repository/sales.repository";
import agenda from "@/queues/agenda.client";
import appAssert from "@/utils/appAssert.utils";
import { Job } from "agenda";
import { DateTime } from "luxon";

const subscriptionRepository = new SubscriptionRepository();
const orderRepository = new OrderRepository();
const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();
const kitchenStockRepository = new KitchenStockRepository();
const salesRepository = new SalesRepository();

const mealPlanService = new MealPlanService(
  mealPlanRepository,
  weeklyMenuRepository,
);
const orderService = new OrderService(
  orderRepository,
  subscriptionRepository,
  mealPlanService,
  kitchenStockRepository,
);

const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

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
      `Invalid weekStartISO: ${weekStartISO}`,
    );

    const weekEnd = weekStart.plus({ days: 4 }).toISODate();
    appAssert(
      weekEnd !== null,
      NOT_FOUND,
      `Failed to compute weekEnd from weekStartISO: ${weekStartISO}`,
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

    let ordersAttempted = 0;
    let ordersCreated = 0;
    const errors: string[] = [];

    for (const sub of subscription) {
      // Fetch deliveryArea from the SaleTransaction metadata — it is not stored
      // on the subscription document itself.
      const saleTx = await salesRepository.findById({
        id: String(sub.saleTransactionId),
        options: { lean: true },
      });
      const deliveryArea = (saleTx as any)?.metadata?.deliveryArea ?? "";

      // For each deliveryDate in the subscription within week
      const dates: string[] = (sub.deliveryDates ?? []).filter(
        (d: string) => d >= weekStart.toISODate()! && d <= weekEnd,
      );

      for (const deliveryDate of dates) {
        const existing = await orderRepository.findOne({
          filter: { subscriptionId: sub._id, deliveryDate },
          options: { lean: true },
        } as any);

        // Only skip if an existing order already has meals filled.
        // If the order exists but meals are empty (created earlier), we should
        // allow backfill to populate the meals.
        if (
          existing &&
          Array.isArray((existing as any).meals) &&
          (existing as any).meals.length > 0
        )
          continue;

        // Find the matching kitchenDate for this deliveryDate
        const dateIndex = (sub.deliveryDates ?? []).indexOf(deliveryDate);
        const kitchenDate = (sub.kitchenDates ?? [])[dateIndex] ?? deliveryDate;

        // Pass only the single missing date so createOrdersService processes just this one
        const singleDateSub = {
          ...sub,
          deliveryDates: [deliveryDate],
          kitchenDates: [kitchenDate],
        };

        ordersAttempted++;
        try {
          await orderService.createOrdersService({
            subscriptionData: singleDateSub as any,
            saleTransactionData: {
              _id: sub.saleTransactionId,
              addressId: (sub as any).addressId,
              paymentIntentId: "backfill",
            } as any,
            sessionData: {
              metadata: {
                mealsPerDay: sub.mealsPerday,
                calories: sub.calories,
                deliveryArea,
                customerNotes: (sub as any).customerNotes ?? "",
              },
              line_items: [],
            } as any,
            session: null as any,
          });
          ordersCreated++;
        } catch (err: any) {
          errors.push(
            `sub:${sub._id} date:${deliveryDate} — ${
              err?.message ?? "unknown error"
            }`,
          );
        }
      }
    }

    const status =
      ordersCreated === 0 && ordersAttempted > 0
        ? "failed"
        : errors.length > 0
          ? "partial"
          : "completed";

    await notificationHandler.createBackfillOrderNotification({
      mealPlanId,
      weekStartISO,
      status,
      ordersCreated,
      ordersAttempted,
      ...(errors.length ? { errors } : {}),
    });
  },
);
