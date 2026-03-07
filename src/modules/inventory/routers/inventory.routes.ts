import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import InventoryController from "../controllers/inventory.controller";
import {
  AggregatedIngredientSchema,
  CreateItemSchema,
  CreateMealCategorySchema,
  CreateMealPlanMealSchema,
  CreateMealSchema,
  DeductKitchenStockSchema,
  GeneratePurchaseRequestSchema,
  MacrosByMealIdQuerySchema,
  MealOptionsQuerySchema,
  PaginatedItemQuerySchema,
  PaginatedMealCategoryQuerySchema,
  PaginatedMealQuerySchema,
  PaginatedPurchaseRequestQuerySchema,
  StockAdjustmentSchema,
  StockAlertSummarySchema,
  UpdateItemSchema,
  UpdateMealCategorySchema,
  UpdateMealPlanMealSchema,
  UpdateMealSchema,
  UpdatePurchaseRequestItemsSchema,
  UpdatePurchaseRequestStatusSchema,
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
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import { sseService } from "@/modules/notifications/config/sse.instance";
import StockAdjustmentRepository from "@/modules/inventory/repository/stock-adjustment.repository";
import PurchaseRequestRepository from "@/modules/inventory/repository/purchase-request.repository";
import PurchaseRequestService from "@/modules/inventory/services/purchase-request.services";
import PurchaseRequestController from "@/modules/inventory/controllers/purchase-request.controller";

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
const stockAdjustmentRepository = new StockAdjustmentRepository();

// NEW: Stock alert repositories
const notificationRepository = new NotificationRepository();

// Existing services
const inventoryService = new InventoryService(
  itemRepository,
  mealRepository,
  mealCategoryRepository,
  mealPlanMealRepository,
  stockAdjustmentRepository,
);

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository,
  inventoryDeductionRepository,
);

// NEW: Stock alert services
const twoWeekForecastService = new TwoWeekForecastService(
  orderRepository,
  itemRepository,
);

const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const stockNotificationHandler = new NotificationHandler(notificationService);

const stockAlertService = new StockAlertService(
  notificationRepository,
  twoWeekForecastService,
  stockNotificationHandler,
);

// Existing controllers
const inventoryController = new InventoryController(inventoryService);
const kitchenStockController = new KitchenStockController(kitchenStockService);

// NEW: Stock alert controller
const stockAlertController = new StockAlertController(
  stockAlertService,
  twoWeekForecastService,
);

// Purchase request
const purchaseRequestRepository = new PurchaseRequestRepository();
const purchaseRequestService = new PurchaseRequestService(
  purchaseRequestRepository,
  twoWeekForecastService,
  itemRepository,
);
const purchaseRequestController = new PurchaseRequestController(
  purchaseRequestService,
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
  inventoryController.getAllItemController,
);
inventoryRouter.get(
  "/inventory-meals/get",
  validateRequest({
    query: PaginatedMealQuerySchema,
  }),
  inventoryController.getAllMealController,
);
inventoryRouter.get(
  "/inventory-meal-category/table",
  validateRequest({
    query: PaginatedMealCategoryQuerySchema,
  }),
  inventoryController.getTabeDataMealCategoryController,
);
inventoryRouter.get(
  "/inventory-meal-category/get-all",
  inventoryController.getAllMealCategoryOptionsController,
);
inventoryRouter.get(
  "/inventory-items/get-options",
  inventoryController.getItemOptionsController,
);
inventoryRouter.get(
  "/inventory-items/item/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getItemByIdController,
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macro/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.getMealPlanMacrosByIdController,
);
inventoryRouter.get(
  "/inventory-meal-plan-meals/macros",
  validateRequest({
    query: MacrosByMealIdQuerySchema,
  }),
  inventoryController.getMacrosPerMealIdController,
);
inventoryRouter.get(
  "/inventory-meals/get-options",
  validateRequest({
    query: MealOptionsQuerySchema,
  }),
  inventoryController.getMealOptionsController,
);
inventoryRouter.get(
  "/kitchen-stock/aggregate",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    query: AggregatedIngredientSchema,
  }),
  kitchenStockController.aggregateKitchenIngredientController,
);

//Post
inventoryRouter.post(
  "/inventory-items/create",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateItemSchema,
  }),
  inventoryController.createItemController,
);
inventoryRouter.post(
  "/inventory-meals/create",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateMealSchema,
  }),
  inventoryController.createMealController,
);
inventoryRouter.post(
  "/inventory-meal-category",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateMealCategorySchema,
  }),
  inventoryController.createMealCategoryController,
);
inventoryRouter.post(
  "/inventory-meal-plan-meals/assign-macros",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateMealPlanMealSchema,
  }),
  inventoryController.assignMacrosMealPlanMeal,
);
inventoryRouter.post(
  "/kitchen-stock/deduct",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    query: DeductKitchenStockSchema,
  }),
  kitchenStockController.duductEndOfDayKitchenStockController,
);

// Stock Adjustment
inventoryRouter.post(
  "/inventory-items/stock-adjustment",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: StockAdjustmentSchema,
  }),
  inventoryController.adjustStockController,
);

//Update
inventoryRouter.patch(
  "/inventory-items/:id/update",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateItemSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateItemController,
);
inventoryRouter.patch(
  "/inventory-meals/:id/update",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealController,
);
inventoryRouter.patch(
  "/inventory-meal-category/:id",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateMealCategorySchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMealCategoryController,
);
inventoryRouter.patch(
  "/inventory-meal-plan-meals/macro/:id",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateMealPlanMealSchema,
    params: ParamsIdSchema,
  }),
  inventoryController.updateMacrosController,
);

//! need to make sure that you cannot delete items that is used by meal library
//Soft delete
inventoryRouter.patch(
  "/inventory-items/:id/delete",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteItemController,
);
inventoryRouter.patch(
  "/inventory-meals/:id/delete",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealAndCascadeMacrosController,
);

// Hard Delete
inventoryRouter.delete(
  "/inventory-meal-category/:id/delete",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  inventoryController.deleteMealCategoryController,
);

// ============================================
// NEW: STOCK ALERT & FORECAST ROUTES
// ============================================

/**
 * Stock Notifications Endpoints
 * For managing low-stock alerts
 */
inventoryRouter.post(
  "/notifications/check",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  stockAlertController.manualStockCheck,
);

/**
 * Two-Week Forecast Endpoints
 * For viewing future demand and reorder recommendations
 */
inventoryRouter.get(
  "/forecast",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  stockAlertController.getAllForecasts,
);

inventoryRouter.get(
  "/forecast/stock-summary",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    query: StockAlertSummarySchema,
  }),
  stockAlertController.getStockAlertSummaryController,
);

inventoryRouter.get(
  "/forecast/:itemId",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  stockAlertController.getItemForecast,
);

inventoryRouter.get(
  "/low-stock",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  stockAlertController.getLowStockItems,
);

// ============================================
// STOCK STATUS REPORT
// ============================================

inventoryRouter.get(
  "/stock-status-report/download",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  stockAlertController.downloadStockStatusReport,
);

// ============================================
// PURCHASE REQUEST ROUTES
// ============================================

inventoryRouter.post(
  "/purchase-requests/generate",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: GeneratePurchaseRequestSchema,
  }),
  purchaseRequestController.generatePurchaseRequest,
);

inventoryRouter.get(
  "/purchase-requests",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    query: PaginatedPurchaseRequestQuerySchema,
  }),
  purchaseRequestController.getPurchaseRequests,
);

inventoryRouter.get(
  "/purchase-requests/:id",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  purchaseRequestController.getPurchaseRequestById,
);

inventoryRouter.patch(
  "/purchase-requests/:id/status",
  authenticate,
  requireRole(UserRole.Admin),
  validateRequest({
    params: ParamsIdSchema,
    body: UpdatePurchaseRequestStatusSchema,
  }),
  purchaseRequestController.updatePurchaseRequestStatus,
);

inventoryRouter.patch(
  "/purchase-requests/:id/items",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
    body: UpdatePurchaseRequestItemsSchema,
  }),
  purchaseRequestController.updateDraftItems,
);

export default inventoryRouter;
