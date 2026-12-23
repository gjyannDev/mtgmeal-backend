import { Router } from "express";
import OrderController from "../controllers/orders.controller";
import OrderService from "../services/orders.services";
import OrderRepository from "@/modules/orders/repository/order.repository";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import { validateRequest } from "@/middleware/validate-request.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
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
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    query: PaginatedDKVQuerySchema,
  }),
  orderController.getDKVOrdersTableDataController,
);
ordersRouter.get(
  "/subscriptions",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  orderController.getAllSubscriptionsWithUsersController,
);
ordersRouter.get(
  "/subscriptions/weekly-counts",
  // Customers need the totals to see which weeks are fully booked
  requireRole(UserRole.Admin, UserRole.Kitchen, UserRole.Customer),
  orderController.getActiveSubscriptionCountsByWeekController,
);
ordersRouter.get(
  "/get-subscriptions/:userId/list",
  requireRole(UserRole.Admin, UserRole.Customer, UserRole.Kitchen),
  validateRequest({
    params: ParamsUserIdSchema,
  }),
  orderController.getAllCustomerSubscriptionsController,
);
ordersRouter.get(
  "/get-orders/:subscriptionId/list",
  requireRole(UserRole.Admin, UserRole.Customer, UserRole.Kitchen),
  validateRequest({
    params: ParamsSubscriptionIdSchema,
  }),
  orderController.getOrdersSubscriptionController,
);

ordersRouter.patch(
  "/subscriptions/:subscriptionId/cancel",
  // Customers must go through a cancellation request (admin approval)
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsSubscriptionIdSchema,
  }),
  orderController.cancelSubscriptionController,
);

export default ordersRouter;
