"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orders_controller_1 = __importDefault(require("../controllers/orders.controller"));
const orders_services_1 = __importDefault(require("../services/orders.services"));
const order_repository_1 = __importDefault(require("../../../modules/orders/repository/order.repository"));
const subscription_repository_1 = __importDefault(require("../../../modules/orders/repository/subscription.repository"));
const weekly_menu_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/weekly.menu.repository"));
const meal_plan_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/meal.plan.repository"));
const meal_plan_services_1 = __importDefault(require("../../../modules/meal-plans/services/meal.plan.services"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const common_schema_1 = require("../../../shared/schema/common.schema");
const order_schema_1 = require("../../../modules/orders/order.schema");
const kitchen_stock_repository_1 = __importDefault(require("../../../modules/inventory/repository/kitchen.stock.repository"));
const ordersRouter = (0, express_1.Router)();
const orderRepository = new order_repository_1.default();
const subscriptionRepository = new subscription_repository_1.default();
const mealPlanRepository = new meal_plan_repository_1.default();
const weeklyMenuRepository = new weekly_menu_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const mealPlanService = new meal_plan_services_1.default(mealPlanRepository, weeklyMenuRepository);
const orderService = new orders_services_1.default(orderRepository, subscriptionRepository, mealPlanService, kitchenStockRepository);
const orderController = new orders_controller_1.default(orderService);
ordersRouter.get("/get-orders", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    query: order_schema_1.PaginatedDKVQuerySchema,
}), orderController.getDKVOrdersTableDataController);
ordersRouter.get("/subscriptions", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), orderController.getAllSubscriptionsWithUsersController);
ordersRouter.get("/subscriptions/weekly-counts", 
// Customers need the totals to see which weeks are fully booked
(0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Customer), orderController.getActiveSubscriptionCountsByWeekController);
ordersRouter.get("/get-subscriptions/:userId/list", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Customer, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsUserIdSchema,
}), orderController.getAllCustomerSubscriptionsController);
ordersRouter.get("/get-orders/:subscriptionId/list", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Customer, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsSubscriptionIdSchema,
}), orderController.getOrdersSubscriptionController);
ordersRouter.patch("/subscriptions/:subscriptionId/cancel", 
// Customers must go through a cancellation request (admin approval)
(0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsSubscriptionIdSchema,
}), orderController.cancelSubscriptionController);
exports.default = ordersRouter;
