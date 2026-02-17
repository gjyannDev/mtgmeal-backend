import mongoose from "mongoose";
import { BAD_REQUEST, NOT_FOUND } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import { logger } from "../../../utils/logs.utils";
import { HandleCheckoutProccessParams } from "../../payments/types/payment.types";
import SalesService from "../../sales/services/sales.services";
import OrderService from "../services/orders.services";
import OrderRepository from "@/modules/orders/repository/order.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import NotificationService from "@/modules/notifications/services/notification.services";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import { sseService } from "@/modules/notifications/config/sse.instance";
import UserRepository from "@/modules/user/repository/user.repository";
import { sendEmailWithReact } from "@/emails/email.services";
import { WelcomeSubscriptionTemplate } from "@/emails/templates";

const orderRepository = new OrderRepository();
const subscriptionRepository = new SubscriptionRepository();
const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();
const kitchenStockRepository = new KitchenStockRepository();
const userRepository = new UserRepository();
const notificationRepository = new NotificationRepository();

const mealPlanService = new MealPlanService(
  mealPlanRepository,
  weeklyMenuRepository,
);

const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

const salesService = new SalesService();
const orderService = new OrderService(
  orderRepository,
  subscriptionRepository,
  mealPlanService,
  kitchenStockRepository,
);

/**
 * Orchestrator: fully transactional using session.withTransaction
 * - All repository/service calls MUST accept and use the passed `session`
 * - Services must NOT call commitTransaction/abortTransaction/endSession themselves
 */
export const handleCheckoutProcessPaid = async ({
  sessionData,
  paymentEventId,
  paymentId,
}: HandleCheckoutProccessParams) => {
  const session = await mongoose.startSession();

  try {
    // Guard: metadata must be present (PayMongo webhook payloads omit it)
    appAssert(
      sessionData?.metadata,
      BAD_REQUEST,
      "Checkout session metadata is missing — cannot process payment",
    );

    const result = await session.withTransaction(
      async () => {
        // 1) Save sale transaction (upsert)
        const { transaction: saleTransaction, created } =
          await salesService.SaveSaleTransactionService({
            checkoutData: sessionData,
            paymentEventId,
            session,
            paymentId,
          });

        appAssert(
          saleTransaction,
          NOT_FOUND,
          "Failed to create sale transaction",
        );

        // 2) Create subscription
        const subscription = await orderService.createSubscriptionService({
          metaData: sessionData.metadata,
          saleTransactionData: saleTransaction,
          session,
        });

        appAssert(subscription, NOT_FOUND, "Failed to create subscription");

        const user = await userRepository.findById({
          id: subscription.userId.toString(),
          options: { select: "email", lean: true },
        });

        if (user) {
          try {
            await notificationHandler.createCustomerSubscriptionNotification({
              customerId: subscription.userId.toString(),
              customerName: sessionData.billing.name,
              customerEmail: user.email || sessionData.billing.email,
              subscriptionType: subscription.mealPlanName,
              startDate: subscription.startDate.toISOString().split("T")[0],
            });

            const { data, error } = await sendEmailWithReact({
              to: user.email,
              subject: "Subscription Successfull!",
              react: WelcomeSubscriptionTemplate({
                customerName: user.email.split("@")[0],
                subscriptionType: subscription.mealPlanName,
                startDate: subscription.startDate.toISOString().split("T")[0],
                endDate: subscription.endDate.toISOString().split("T")[0],
                deliveryWindow: subscription.deliveryWindow,
                mealsPerDay: subscription.mealsPerday,
              }),
            });

            if (error) console.error(error);
          } catch (notifError) {
            // Log but don't fail transaction if notification fails
            logger.warn(
              "Failed to create subscription notification: %s",
              (notifError as Error)?.message ?? notifError,
            );
          }
        }

        // 3) Create orders
        const orders = await orderService.createOrdersService({
          subscriptionData: subscription,
          saleTransactionData: saleTransaction,
          sessionData,
          session,
        });

        appAssert(orders, NOT_FOUND, "Failed to create orders");

        return {
          saleTransaction,
          created,
          subscription,
          orders,
        };
      },
      {
        readPreference: "primary",
        readConcern: { level: "local" },
        writeConcern: { w: "majority" },
      },
    );

    if (!result) {
      throw new Error("Transaction completed but no result was returned");
    }

    const { saleTransaction, created, subscription, orders } = result as {
      saleTransaction: any;
      created: boolean;
      subscription: any;
      orders: any[];
    };

    logger.info(
      "Processed job for paymentIntent=%s created=%s subscription=%s orders=%d",
      saleTransaction?.paymentIntentId ?? "unknown",
      created,
      subscription?._id?.toString() ?? "unknown",
      Array.isArray(orders) ? orders.length : 0,
    );

    return result;
  } catch (error: any) {
    logger.error("Failed to process job: %s", error?.message ?? error);
    throw error;
  } finally {
    try {
      session.endSession();
    } catch (e) {
      logger.warn(
        "Failed to end session cleanly: %s",
        (e as Error)?.message ?? e,
      );
    }
  }
};
