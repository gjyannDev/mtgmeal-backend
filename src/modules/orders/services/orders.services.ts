import { DateTime } from "luxon";
import BaseService from "../../../shared/BaseService";
import { FindPaginatedDataParams } from "../../../shared/types/db-types";
import OrderRepository from "../repository/order.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import {
  CreateOrderParams,
  CreateSubscriptionParams,
  IOrderDocument,
  ISubscriptionDocument,
  OrderStatus,
  SubscriptionStatus,
} from "../types/orders.types";
import {
  checkDateMondayISO,
  computeDeliveryDatesWithKitchen,
  computeEndDateISO,
} from "../utils/date.orders.utils";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import { TargetSlotTypes } from "@/modules/meal-plans/types/meal.plan.types";
import {
  pickSlotsForMealsPerDayHighProteinPlan,
  pickSlotsForMealsPerDayLifeStylePlan,
} from "@/modules/meal-plans/utils/meal.plan.utils";
import InventoryService from "@/modules/inventory/services/inventory.services";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import MealRepository from "@/modules/inventory/repository/meal.repository";
import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import appAssert from "@/utils/appAssert.utils";
import { NOT_FOUND } from "@/constants/httpStatusCode";

const itemRepository = new ItemRepository();
const mealRepository = new MealRepository();
const mealCategoryRepository = new MealCategoryRepository();
const mealPlanMealRepository = new MealPlanMealRespository();

export default class OrderService {
  private readonly orderCrud: BaseService<IOrderDocument>;
  private readonly subscriptionCrud: BaseService<ISubscriptionDocument>;

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly mealPlanService: MealPlanService
  ) {
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
    this.subscriptionCrud = new BaseService<ISubscriptionDocument>(
      subscriptionRepository
    );
  }

  createOrdersService = async ({
    subscriptionData,
    saleTransactionData,
    sessionData,
    session,
  }: CreateOrderParams) => {
    const metaData = sessionData.metadata;
    const inventoryService = new InventoryService(
      itemRepository,
      mealRepository,
      mealCategoryRepository,
      mealPlanMealRepository
    );

    const orders: any[] = [];

    // Dates
    const deliveryDates: string[] = subscriptionData.deliveryDates;
    const kitchenDates: string[] = subscriptionData.kitchenDates;

    const mealsPerDay = Number(
      metaData.mealsPerDay ?? subscriptionData.mealsPerday ?? 1
    );

    for (let i = 0; i < deliveryDates.length; i++) {
      const deliveryDate = deliveryDates[i];
      const kitchenDate = kitchenDates[i];
      let selectedMealsPerDay: TargetSlotTypes[] = [];

      const isPM =
        String(subscriptionData.deliveryWindow ?? "").toUpperCase() === "PM";
      const menuDate = isPM
        ? DateTime.fromISO(kitchenDate, { zone: "Asia/Manila" })
            .plus({ days: 1 })
            .toISODate()
        : deliveryDate;

      const daySlots = await this.mealPlanService.getPublishedDaySlots(
        String(subscriptionData.mealPlanId),
        menuDate ?? ""
      );

      if (!daySlots || daySlots.length === 0) {
        continue;
      }

      if (subscriptionData.mealPlanName === "High Protein Plan") {
        selectedMealsPerDay = pickSlotsForMealsPerDayHighProteinPlan(
          daySlots,
          mealsPerDay
        );
      } else if (subscriptionData.mealPlanName === "Life Style Plan") {
        selectedMealsPerDay = pickSlotsForMealsPerDayLifeStylePlan(
          daySlots,
          mealsPerDay
        );
      }

      const meals = await Promise.all(
        selectedMealsPerDay.map(async (s) => ({
          slot: s.slot,
          snapshot: await inventoryService.buildMealSnapShot(
            String(s.mealId),
            String(subscriptionData.mealPlanId)
          ),
        }))
      );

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
          paymentIntentId: saleTransactionData.paymentIntentId,
          kitchenDate,
          meals,
        },
        $setOnInsert: {
          createdFrom: "checkout_webhook",
        },
      };

      const order = await this.orderRepository.updateOrCreateOrders({
        filter,
        update,
        session,
      });

      orders.push(order);
    }

    return orders;
  };

  getTableOrdersData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<IOrderDocument>) => {
    return this.orderCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  };

  createSubscriptionService = async ({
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
      await this.subscriptionRepository.updateOrCreateSubscription({
        filter,
        update,
        session,
      });

    return subscription;
  };

  getAllCustomerSubscriptions = async (userId: string) => {
    const options = {
      select:
        "_id createdAt startDate endDate mealPlanName daysOccurences subscriptionStatus deliveryType deliveryWindow calories saleTransactionId",
      populate: {
        path: "saleTransactionId",
        select: "metadata.address metadata.label",
      },
      lean: true,
    };

    const subscriptions = await this.subscriptionCrud.findAllDataInCollection({
      filter: {
        userId,
      },
      options,
    });
    appAssert(
      subscriptions !== null && subscriptions !== undefined,
      NOT_FOUND,
      "Failed to get all of the subscriptions."
    );

    return {
      subscriptions,
    };
  };

  getOrdersSubscription = async (subscriptionId: string) => {
    const options = {
      select: "_id orderStatus kitchenDate deliveryDate",
      lean: true,
    };

    const orders = await this.orderCrud.findAllDataInCollection({
      filter: {
        subscriptionId,
      },
      options,
    });
    appAssert(
      orders !== null && orders !== undefined,
      NOT_FOUND,
      "Failed to get all of the orders."
    );

    return {
      orders,
    };
  };
}
