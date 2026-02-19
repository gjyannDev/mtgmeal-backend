import { Router } from "express";
import OrderController from "../controllers/orders.controller";
import OrderService from "../services/orders.services";
import OrderRepository from "@/modules/orders/repository/order.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import { validateRequest } from "@/middleware/validate-request.middleware";
import {
  ParamsSubscriptionIdSchema,
  ParamsUserIdSchema,
} from "@/shared/schema/common.schema";
import { PaginatedDKVQuerySchema } from "@/modules/orders/order.schema";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";

const ordersRouter = Router();

const orderRepository = new OrderRepository();
const subscriptionRepository = new SubscriptionRepository();
const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();
const kitchenStockRepository = new KitchenStockRepository();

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
const orderController = new OrderController(orderService);

ordersRouter.get(
  "/get-orders",
  validateRequest({
    query: PaginatedDKVQuerySchema,
  }),
  orderController.getDKVOrdersTableDataController,
);
ordersRouter.get(
  "/subscriptions",
  orderController.getAllSubscriptionsWithUsersController,
);
ordersRouter.get(
  "/subscriptions/weekly-counts",
  orderController.getActiveSubscriptionCountsByWeekController,
);
ordersRouter.get(
  "/get-subscriptions/:userId/list",
  validateRequest({
    params: ParamsUserIdSchema,
  }),
  orderController.getAllCustomerSubscriptionsController,
);
ordersRouter.get(
  "/get-orders/:subscriptionId/list",
  validateRequest({
    params: ParamsSubscriptionIdSchema,
  }),
  orderController.getOrdersSubscriptionController,
);

ordersRouter.patch(
  "/subscriptions/:subscriptionId/cancel",
  validateRequest({
    params: ParamsSubscriptionIdSchema,
  }),
  orderController.cancelSubscriptionController,
);

export default ordersRouter;
