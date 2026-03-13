import mongoose from "mongoose";
import { BAD_REQUEST, NOT_FOUND } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import { logger } from "../../../utils/logs.utils";
import {
  HandleCheckoutProccessParams,
  FailedPaymentJob,
} from "../../payments/types/payment.types";
import SalesService from "../../sales/services/sales.services";
import SaleTransactions from "../../sales/models/sale-transactions.model";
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
import {
  WelcomeSubscriptionTemplate,
  PaymentFailedTemplate,
} from "@/emails/templates";
import AppSettings from "@/modules/user/models/app-settings.model";
import Subscription from "@/modules/orders/models/subscription.model";
import { SubscriptionStatus } from "@/modules/orders/types/orders.types";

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
  // Idempotency pre-check: skip if this event was already processed
  const existingTransaction = await SaleTransactions.findOne({
    paymentEventId,
  }).lean();

  if (existingTransaction) {
    logger.info(
      "Payment event %s already processed (transaction %s) — skipping duplicate",
      paymentEventId,
      existingTransaction._id.toString(),
    );
    return { skipped: true, reason: "duplicate_event" };
  }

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

        // Safety check: verify slot capacity inside transaction
        const weekStart = sessionData.metadata.startDate;
        const settings = await AppSettings.findOne({}).lean();
        const maxPerWeek =
          settings?.subscriptionSettings?.maxActiveSubscriptionsPerWeek ?? 500;

        const activeCountResult = await Subscription.aggregate([
          {
            $match: {
              subscriptionStatus: SubscriptionStatus.Active,
              startDate: new Date(weekStart),
            },
          },
          { $group: { _id: null, count: { $sum: "$quantity" } } },
        ]).session(session);

        const currentCount = activeCountResult[0]?.count ?? 0;
        appAssert(
          currentCount < maxPerWeek,
          BAD_REQUEST,
          `Week ${weekStart} is at full capacity (${currentCount}/${maxPerWeek}). Subscription cannot be created.`,
        );

        // 2) Create subscription
        const subscription = await orderService.createSubscriptionService({
          metaData: sessionData.metadata,
          saleTransactionData: saleTransaction,
          session,
        });

        appAssert(subscription, NOT_FOUND, "Failed to create subscription");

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

    // Send notification + email AFTER transaction commits.
    // Guard with `created` to prevent duplicates from concurrent jobs that both pass
    // the idempotency pre-check before either one commits (race condition). Only the
    // job that actually inserted the new SaleTransaction (created=true) should fire
    // side effects; the other job updated an existing doc and must skip them.
    const user = created
      ? await userRepository.findById({
          id: subscription.userId.toString(),
          options: { select: "email", lean: true },
        })
      : null;

    if (user) {
      try {
        await notificationHandler.createCustomerSubscriptionNotification({
          customerId: subscription.userId.toString(),
          customerName: sessionData.billing.name,
          customerEmail: user.email || sessionData.billing.email,
          subscriptionType: subscription.mealPlanName,
          startDate: subscription.startDate.toISOString().split("T")[0],
        });

        const { error } = await sendEmailWithReact({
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
        logger.warn(
          "Failed to send subscription notification/email: %s",
          (notifError as Error)?.message ?? notifError,
        );
      }
    }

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

/**
 * Handle failed payment events from PayMongo webhook.
 * - Updates existing sale transaction status to "failed" (if found)
 * - Notifies admins via notification system
 * - Sends failure email to the customer
 */
export const handleProcessFailedPayment = async ({
  paymentEventId,
  paymentId,
  failedCode,
  failedMessage,
  customerEmail,
  customerName,
  amount,
  currency,
}: FailedPaymentJob) => {
  logger.info(
    "Processing failed payment — event=%s paymentId=%s code=%s",
    paymentEventId,
    paymentId,
    failedCode ?? "unknown",
  );

  // Update sale transaction status if one exists for this payment
  let saleTransaction = null;
  if (paymentId) {
    saleTransaction = await SaleTransactions.findOneAndUpdate(
      { paymentId },
      { $set: { status: "failed" } },
      { new: true },
    ).lean();

    if (saleTransaction) {
      logger.info(
        "Marked sale transaction %s as failed (paymentId=%s)",
        saleTransaction._id.toString(),
        paymentId,
      );
    } else {
      logger.warn(
        "No existing sale transaction found for paymentId=%s — payment may have failed before checkout completed",
        paymentId,
      );
    }
  }

  // Notify admins about the failed payment
  try {
    await notificationHandler.createPaymentFailedNotification({
      paymentEventId,
      paymentId: paymentId ?? "unknown",
      customerName: customerName ?? saleTransaction?.customerName ?? "Unknown",
      customerEmail:
        customerEmail ?? saleTransaction?.customerEmail ?? "unknown",
      failedCode: failedCode ?? "unknown",
      failedMessage: failedMessage ?? "Payment processing failed",
      amount: amount ?? saleTransaction?.amount,
      currency: currency ?? saleTransaction?.currency ?? "PHP",
    });
  } catch (notifError) {
    logger.warn(
      "Failed to create payment-failed notification: %s",
      (notifError as Error)?.message ?? notifError,
    );
  }

  // Send failure email to customer
  const recipientEmail =
    customerEmail ?? saleTransaction?.customerEmail ?? null;

  if (recipientEmail) {
    try {
      await sendEmailWithReact({
        to: recipientEmail,
        subject: "Payment Failed — Action Required",
        react: PaymentFailedTemplate({
          customerName:
            customerName ??
            saleTransaction?.customerName ??
            recipientEmail.split("@")[0],
          failedMessage:
            failedMessage ?? "Your payment could not be processed.",
          amount: amount ?? saleTransaction?.amount,
          currency: currency ?? saleTransaction?.currency ?? "PHP",
        }),
      });
    } catch (emailError) {
      logger.warn(
        "Failed to send payment-failed email to %s: %s",
        recipientEmail,
        (emailError as Error)?.message ?? emailError,
      );
    }
  } else {
    logger.warn(
      "No customer email available for failed payment event %s — skipping email",
      paymentEventId,
    );
  }

  logger.info("Finished processing failed payment event %s", paymentEventId);
};
