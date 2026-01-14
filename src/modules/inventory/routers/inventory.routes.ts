import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import InventoryController from "../controllers/inventory.controller";
import {
  AggregatedIngredientSchema,
  CreateItemSchema,
  CreateMealCategorySchema,
  CreateMealPlanMealSchema,
  CreateMealSchema,
  DeductKitchenStockSchema,
  MacrosByMealIdQuerySchema,
  PaginatedItemQuerySchema,
  PaginatedMealCategoryQuerySchema,
  PaginatedMealQuerySchema,
  UpdateItemSchema,
  UpdateMealCategorySchema,
  UpdateMealPlanMealSchema,
  UpdateMealSchema,
} from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import MealRepository from "../repository/meal.repository";
import InventoryService from "../services/inventory.services";
import { ParamsIdSchema } from "@/shared/schema/common.schema";
import OrderRepository from "@/modules/orders/repository/order.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import { KitchenStockController } from "@/modules/inventory/controllers/kitchen.stock.controller";
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";
import TwoWeekForecastService from "@/modules/inventory/services/two-week.forecast.services";
import StockAlertController from "@/modules/inventory/controllers/stock.alert.controller";
import StockAlertService from "@/modules/inventory/services/stock.alert.services";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import StockNotificationHandler from "@/modules/notifications/services/handlers/stock.notification.handler";

// NEW: Import stock alert dependencies

const inventoryRouter = Router();

// Existing repositories
const itemRepository = new ItemRepository();
const mealRepository = new MealRepository();
const mealCategoryRepository = new MealCategoryRepository();
const mealPlanMealRepository = new MealPlanMealRespository();
const orderRepository = new OrderRepository();
const kitchenStockRepository = new KitchenStockRepository();
const inventoryDeductionRepository = new InventoryDeductionRepository();

// NEW: Stock alert repositories
const notificationRepository = new NotificationRepository();

// Existing services
const inventoryService = new InventoryService(
  itemRepository,
  mealRepository,
  mealCategoryRepository,
  mealPlanMealRepository
);

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository,
  inventoryDeductionRepository
);

// NEW: Stock alert services
const twoWeekForecastService = new TwoWeekForecastService(
  orderRepository,
  itemRepository
);

const notificationService = new NotificationService(notificationRepository);
const stockNotificationHandler = new StockNotificationHandler(
  notificationService
);

const stockAlertService = new StockAlertService(
  notificationRepository,
  twoWeekForecastService,
  stockNotificationHandler
);

// Existing controllers
const inventoryController = new InventoryController(inventoryService);
const kitchenStockController = new KitchenStockController(kitchenStockService);

// NEW: Stock alert controller
const stockAlertController = new StockAlertController(
  stockAlertService,
  twoWeekForecastService
);

// ============================================
// EXISTING ROUTES (unchanged)
// ============================================

//Get
inventoryRouter.get(
  "/inventory-items/get",
  validateRequest({
    query: PaginatedItemQuerySchema,
  }),
  inventoryController.getAllItemController
);
inventoryRouter.get(
  "/inventory-meals/get",
  validateRequest({
    query: PaginatedMealQuerySchema,
  }),
  inventoryController.getAllMealController
);
inventoryRouter.get(
  "/inventory-meal-category/table",
  validateRequest({
    query: PaginatedMealCategoryQuerySchema,
  }),
  inventoryController.getTabeDataMealCategoryController
);
inventoryRouter.get(
  "/inventory-meal-category/get-all",
  inventoryController.getAllMealCategoryOptionsController
);
inventoryRouter.get(
  "/inventory-items/get-options",
  inventoryController.getItemOptionsController
);
inventoryRouter.get(
  "/inventory-items/item/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getItemByIdController
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macro/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getMealPlanMacrosByIdController
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macros",
  validateRequest({
    query: MacrosByMealIdQuerySchema,
  }),
  inventoryController.getMacrosPerMealIdController
);
inventoryRouter.get(
  "/inventory-meals/get-options",
  inventoryController.getMealOptionsController
);
inventoryRouter.get(
  "/kitchen-stock/aggregate",
  validateRequest({
    query: AggregatedIngredientSchema,
  }),
  kitchenStockController.aggregateKitchenIngredientController
);

//Post
inventoryRouter.post(
  "/inventory-items/create",
  validateRequest({
    body: CreateItemSchema,
  }),
  inventoryController.createItemController
);
inventoryRouter.post(
  "/inventory-meals/create",
  validateRequest({
    body: CreateMealSchema,
  }),
  inventoryController.createMealController
);
inventoryRouter.post(
  "/inventory-meal-category",
  validateRequest({
    body: CreateMealCategorySchema,
  }),
  inventoryController.createMealCategoryController
);
inventoryRouter.post(
  "/inventory-meal-plan-meals/assign-macros",
  validateRequest({
    body: CreateMealPlanMealSchema,
  }),
  inventoryController.assignMacrosMealPlanMeal
);
inventoryRouter.post(
  "/kitchen-stock/deduct",
  validateRequest({
    query: DeductKitchenStockSchema,
  }),
  kitchenStockController.duductEndOfDayKitchenStockController
);

//Update
inventoryRouter.patch(
  "/inventory-items/:id/update",
  validateRequest({
    body: UpdateItemSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateItemController
);
inventoryRouter.patch(
  "/inventory-meals/:id/update",
  validateRequest({
    body: UpdateMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealController
);
inventoryRouter.patch(
  "/inventory-meal-category/:id",
  validateRequest({
    body: UpdateMealCategorySchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealCategoryController
);
inventoryRouter.patch(
  "/inventory-meal-plan-meals/macro/:id",
  validateRequest({
    body: UpdateMealPlanMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMacrosController
);

//! need to make sure that you cannot delete items that is used by meal library
//Soft delete
inventoryRouter.patch(
  "/inventory-items/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteItemController
);
inventoryRouter.patch(
  "/inventory-meals/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealAndCascadeMacrosController
);

// Hard Delete
inventoryRouter.delete(
  "/inventory-meal-category/:id/delete",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealCategoryController
);

// ============================================
// NEW: STOCK ALERT & FORECAST ROUTES
// ============================================

/**
 * Stock Notifications Endpoints
 * For managing low-stock alerts
 */

// GET /api/inventory/notifications - Get paginated notifications with filters
inventoryRouter.get(
  "/notifications",
  stockAlertController.getPaginatedNotifications
);

// GET /api/inventory/notifications/unread - Get unread notifications (for badge count)
inventoryRouter.get(
  "/notifications/unread",
  stockAlertController.getUnreadNotifications
);

// GET /api/inventory/notifications/active - Get active notifications (unread + read)
inventoryRouter.get(
  "/notifications/active",
  stockAlertController.getActiveNotifications
);

// PATCH /api/inventory/notifications/:id/read - Mark notification as read
inventoryRouter.patch(
  "/notifications/:id/read",
  validateRequest({
    params: ParamsIdSchema,
  }),
  stockAlertController.markAsRead
);

// PATCH /api/inventory/notifications/:id/dismiss - Dismiss notification
inventoryRouter.patch(
  "/notifications/:id/dismiss",
  validateRequest({
    params: ParamsIdSchema,
  }),
  stockAlertController.dismissNotification
);

// POST /api/inventory/notifications/dismiss-item/:itemId - Dismiss all for item
inventoryRouter.post(
  "/notifications/dismiss-item/:itemId",
  validateRequest({
    params: ParamsIdSchema,
  }),
  stockAlertController.dismissAllForItem
);

// POST /api/inventory/notifications/check - Manually trigger stock check
inventoryRouter.post(
  "/notifications/check",
  stockAlertController.manualStockCheck
);

/**
 * Two-Week Forecast Endpoints
 * For viewing future demand and reorder recommendations
 */

// GET /api/inventory/forecast - Get forecast for all items
inventoryRouter.get("/forecast", stockAlertController.getAllForecasts);

// GET /api/inventory/forecast/:itemId - Get forecast for specific item
inventoryRouter.get(
  "/forecast/:itemId",
  validateRequest({
    params: ParamsIdSchema,
  }),
  stockAlertController.getItemForecast
);

// GET /api/inventory/low-stock - Get only items needing reorder
inventoryRouter.get("/low-stock", stockAlertController.getLowStockItems);

export default inventoryRouter;
