import { DateTime } from "luxon";
import BaseService from "../../../shared/BaseService";
import { FindPaginatedDataParams } from "../../../shared/types/db-types";
import OrderRepository from "../repository/order.repository";
import SubscriptionRepository from "../repository/subscription.repository";
import {
  CreateOrderParams,
  CreateSubscriptionParams,
  DKVOrderTableParams,
  IOrderDocument,
  ISubscriptionDocument,
  OrderStatus,
  SubscriptionStatus,
} from "../types/orders.types";
import {
  checkDateMondayISO,
  computeDeliveryDatesWithKitchen,
  computeEndDateISO,
  parseEncodedQueryDateToISO,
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
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";
import { IInventoryDeductionRunDocument } from "@/modules/inventory/types/kitchen.stock.types";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import StockAdjustmentRepository from "@/modules/inventory/repository/stock-adjustment.repository";
import { releaseWeeklySlot } from "./weekly-slot.services";

const itemRepository = new ItemRepository();
const mealRepository = new MealRepository();
const mealCategoryRepository = new MealCategoryRepository();
const mealPlanMealRepository = new MealPlanMealRespository();
const orderRepository = new OrderRepository();
const kitchenStockRepository = new KitchenStockRepository();
const inventoryDeductionRepository = new InventoryDeductionRepository();
const stockAdjustmentRepository = new StockAdjustmentRepository();

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository,
  inventoryDeductionRepository,
);

export default class OrderService {
  private readonly orderCrud: BaseService<IOrderDocument>;
  private readonly subscriptionCrud: BaseService<ISubscriptionDocument>;
  private readonly kitchenStockCrud: BaseService<IInventoryDeductionRunDocument>;

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly mealPlanService: MealPlanService,
    private readonly kitchenStockRepository: KitchenStockRepository,
  ) {
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
    this.subscriptionCrud = new BaseService<ISubscriptionDocument>(
      subscriptionRepository,
    );
    this.kitchenStockCrud = new BaseService<IInventoryDeductionRunDocument>(
      kitchenStockRepository,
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
      mealPlanMealRepository,
      stockAdjustmentRepository,
    );

    const orders: any[] = [];

    // Dates
    const deliveryDates: string[] = subscriptionData.deliveryDates;
    const kitchenDates: string[] = subscriptionData.kitchenDates;

    const mealsPerDay = Number(
      metaData.mealsPerDay ?? subscriptionData.mealsPerday ?? 1,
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
        menuDate ?? "",
      );

      if (!daySlots || daySlots.length === 0) {
        continue;
      }

      if (subscriptionData.mealPlanName === "High Protein Plan") {
        selectedMealsPerDay = pickSlotsForMealsPerDayHighProteinPlan(
          daySlots,
          mealsPerDay,
        );
      } else {
        // Default to Life Style Plan slot picking for all other plans
        selectedMealsPerDay = pickSlotsForMealsPerDayLifeStylePlan(
          daySlots,
          mealsPerDay,
        );
      }

      const meals = await Promise.all(
        selectedMealsPerDay.map(async (s) => ({
          slot: s.slot,
          snapshot: await inventoryService.buildMealSnapShot(
            String(s.mealId),
            String(subscriptionData.mealPlanId),
          ),
        })),
      );

      const filter = { subscriptionId: subscriptionData._id, deliveryDate };

      const update = {
        $set: {
          userId: subscriptionData.userId,
          subscriptionId: subscriptionData._id,
          saleTransactionId: saleTransactionData._id,
          addressId: saleTransactionData.addressId,
          mealPlanName: subscriptionData.mealPlanName,
          deliveryDate,
          deliveryWindow: subscriptionData.deliveryWindow,
          deliveryType: subscriptionData.deliveryType,
          deliveryArea: metaData.deliveryArea,
          orderStatus: OrderStatus.Scheduled,
          paymentIntentId: saleTransactionData.paymentIntentId,
          kitchenDate,
          meals,
          customerNotes: metaData.customerNotes,
          numberOfMeals: metaData.mealsPerDay,
          calories: metaData.calories,
        },
        $setOnInsert: {
          createdFrom: "checkout_webhook",
        },
      };

      const order = await this.orderRepository.findOrCreate({
        filter,
        update,
        session,
      });

      orders.push(order);
    }

    return orders;
  };

  getTableOrdersData = async ({
    kitchenDate,
    deliveryArea,
    deliveryWindow,
    customerNotes,
    pageIndex,
    pageSize,
  }: DKVOrderTableParams) => {
    const query: Record<string, any> = {
      orderStatus: {
        $nin: [OrderStatus.Cancelled],
      },
    };

    if (kitchenDate) {
      query.kitchenDate = parseEncodedQueryDateToISO(kitchenDate);
    }

    if (deliveryArea && typeof deliveryArea === "string") {
      query.deliveryArea = deliveryArea;
    }

    if (deliveryWindow && typeof deliveryWindow === "string") {
      query.deliveryWindow = deliveryWindow;
    }

    if (customerNotes === "with_notes") {
      query.customerNotes = { $nin: [null, ""] };
    } else if (customerNotes === "without_notes") {
      query.customerNotes = { $in: [null, ""] };
    }

    const options = {
      select:
        "saleTransactionId mealPlanName orderStatus deliveryType deliveryWindow createdAt updatedAt kitchenDate deliveryDate deliveryArea customerNotes",
      populate: {
        path: "saleTransactionId",
        select: "customerName",
      },
      lean: true,
    };

    const ordersData = await this.orderCrud.findPaginatedData({
      filter: query,
      pageIndex,
      pageSize,
      sort: { createdAt: 1 },
      options,
    });

    const aggregatedIngredientsData =
      await kitchenStockService.aggregateKitchenIngredientsService({
        kitchenDateISO: parseEncodedQueryDateToISO(kitchenDate) ?? "",
        deliveryArea,
        deliveryWindow,
        customerNotes,
      });

    return {
      ordersData,
      aggregatedIngredientsData: {
        rows: aggregatedIngredientsData,
        totalCount: aggregatedIngredientsData.length,
      },
    };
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
      endDate,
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
        select: "amount metadata.address metadata.label metadata.customerNotes",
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
      "Failed to get all of the subscriptions.",
    );

    return {
      subscriptions,
    };
  };

  getOrdersSubscription = async (subscriptionId: string, ownerId?: string) => {
    if (ownerId) {
      const subscription = await this.subscriptionCrud.findOne({
        filter: { _id: subscriptionId, userId: ownerId },
        options: { select: "_id", lean: true },
      });
      appAssert(subscription, NOT_FOUND, "Subscription not found.");
    }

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
      "Failed to get all of the orders.",
    );

    return {
      orders,
    };
  };

  /**
   * Returns active subscription counts grouped by week start date (Monday),
   * only for weeks from today onward.
   */
  getActiveSubscriptionCountsByWeek = async () => {
    const now = new Date();
    // Start from the beginning of today
    now.setHours(0, 0, 0, 0);
    return this.subscriptionRepository.countActiveSubscriptionsByWeek(now);
  };

  cancelSubscription = async (subscriptionId: string) => {
    // Update subscription status to cancelled
    const subscription = await this.subscriptionRepository.updateById({
      id: subscriptionId,
      update: { subscriptionStatus: SubscriptionStatus.Cancelled },
      options: { new: true },
    });

    appAssert(subscription, NOT_FOUND, "Subscription not found.");

    // Release the weekly slot so another customer can subscribe
    const weekStart = subscription.startDate.toISOString().split("T")[0];
    await releaseWeeklySlot(weekStart);

    // Cancel all scheduled orders for this subscription
    await this.orderRepository.updateMany({
      filter: {
        subscriptionId,
        orderStatus: OrderStatus.Scheduled,
      },
      update: {
        orderStatus: OrderStatus.Cancelled,
      },
    });

    return subscription;
  };

  getAllSubscriptionsWithUsers = async (params: {
    page: number;
    limit: number;
    search?: string;
    mealPlanName?: string;
    subscriptionStatus?: string;
  }) => {
    const { page, limit, search, mealPlanName, subscriptionStatus } = params;
    const pageIndex = page - 1;

    const filter: Record<string, unknown> = {};

    if (mealPlanName) {
      filter.mealPlanName = mealPlanName;
    }

    if (subscriptionStatus) {
      filter.subscriptionStatus = subscriptionStatus;
    }

    const { rows, totalCount } = await this.subscriptionCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize: limit,
      sort: { createdAt: -1 },
      options: {
        lean: true,
        populate: [
          {
            path: "userId",
            select: "_id email verified role createdAt updatedAt",
          },
          {
            path: "saleTransactionId",
            select: "customerName",
          },
        ],
      },
    });

    let subscriptions = rows as any[];

    if (search) {
      const searchRegex = new RegExp(search, "i");
      subscriptions = subscriptions.filter((sub) => {
        const emailMatch =
          sub.userId &&
          typeof sub.userId === "object" &&
          searchRegex.test(sub.userId.email);
        const nameMatch =
          sub.saleTransactionId &&
          typeof sub.saleTransactionId === "object" &&
          sub.saleTransactionId.customerName &&
          searchRegex.test(sub.saleTransactionId.customerName);
        return emailMatch || nameMatch;
      });
    }

    return {
      subscriptions,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  };
}
