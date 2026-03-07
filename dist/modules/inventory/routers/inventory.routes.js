"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const meal_category_repository_1 = __importDefault(require("../../../modules/inventory/repository/meal-category.repository"));
const meal_plan_meal_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/meal-plan.meal.repository"));
const express_1 = require("express");
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const inventory_controller_1 = __importDefault(require("../controllers/inventory.controller"));
const inventory_schema_1 = require("../inventory.schema");
const item_repository_1 = __importDefault(require("../repository/item.repository"));
const meal_repository_1 = __importDefault(require("../repository/meal.repository"));
const inventory_services_1 = __importDefault(require("../services/inventory.services"));
const common_schema_1 = require("../../../shared/schema/common.schema");
const order_repository_1 = __importDefault(require("../../../modules/orders/repository/order.repository"));
const kitchen_stock_repository_1 = __importDefault(require("../../../modules/inventory/repository/kitchen.stock.repository"));
const kitchen_stock_services_1 = __importDefault(require("../../../modules/inventory/services/kitchen.stock.services"));
const kitchen_stock_controller_1 = require("../../../modules/inventory/controllers/kitchen.stock.controller");
const inventory_deduction_repository_1 = __importDefault(require("../../../modules/inventory/repository/inventory.deduction.repository"));
const two_week_forecast_services_1 = __importDefault(require("../../../modules/inventory/services/two-week.forecast.services"));
const stock_alert_controller_1 = __importDefault(require("../../../modules/inventory/controllers/stock.alert.controller"));
const stock_alert_services_1 = __importDefault(require("../../../modules/inventory/services/stock.alert.services"));
const notification_repository_1 = __importDefault(require("../../../modules/notifications/repository/notification.repository"));
const notification_services_1 = __importDefault(require("../../../modules/notifications/services/notification.services"));
const notification_handler_1 = __importDefault(require("../../../modules/notifications/services/handlers/notification.handler"));
const sse_instance_1 = require("../../../modules/notifications/config/sse.instance");
const stock_adjustment_repository_1 = __importDefault(require("../../../modules/inventory/repository/stock-adjustment.repository"));
const purchase_request_repository_1 = __importDefault(require("../../../modules/inventory/repository/purchase-request.repository"));
const purchase_request_services_1 = __importDefault(require("../../../modules/inventory/services/purchase-request.services"));
const purchase_request_controller_1 = __importDefault(require("../../../modules/inventory/controllers/purchase-request.controller"));
// NEW: Import stock alert dependencies
const inventoryRouter = (0, express_1.Router)();
// Existing repositories
const itemRepository = new item_repository_1.default();
const mealRepository = new meal_repository_1.default();
const mealCategoryRepository = new meal_category_repository_1.default();
const mealPlanMealRepository = new meal_plan_meal_repository_1.default();
const orderRepository = new order_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const inventoryDeductionRepository = new inventory_deduction_repository_1.default();
const stockAdjustmentRepository = new stock_adjustment_repository_1.default();
// NEW: Stock alert repositories
const notificationRepository = new notification_repository_1.default();
// Existing services
const inventoryService = new inventory_services_1.default(itemRepository, mealRepository, mealCategoryRepository, mealPlanMealRepository, stockAdjustmentRepository);
const kitchenStockService = new kitchen_stock_services_1.default(kitchenStockRepository, itemRepository, orderRepository, inventoryDeductionRepository);
// NEW: Stock alert services
const twoWeekForecastService = new two_week_forecast_services_1.default(orderRepository, itemRepository);
const notificationService = new notification_services_1.default(notificationRepository, sse_instance_1.sseService);
const stockNotificationHandler = new notification_handler_1.default(notificationService);
const stockAlertService = new stock_alert_services_1.default(notificationRepository, twoWeekForecastService, stockNotificationHandler);
// Existing controllers
const inventoryController = new inventory_controller_1.default(inventoryService);
const kitchenStockController = new kitchen_stock_controller_1.KitchenStockController(kitchenStockService);
// NEW: Stock alert controller
const stockAlertController = new stock_alert_controller_1.default(stockAlertService, twoWeekForecastService);
// Purchase request
const purchaseRequestRepository = new purchase_request_repository_1.default();
const purchaseRequestService = new purchase_request_services_1.default(purchaseRequestRepository, twoWeekForecastService, itemRepository);
const purchaseRequestController = new purchase_request_controller_1.default(purchaseRequestService);
// ============================================
// EXISTING ROUTES (unchanged)
// ============================================
//Get
inventoryRouter.get("/inventory-items/get", (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.PaginatedItemQuerySchema,
}), inventoryController.getAllItemController);
inventoryRouter.get("/inventory-meals/get", (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.PaginatedMealQuerySchema,
}), inventoryController.getAllMealController);
inventoryRouter.get("/inventory-meal-category/table", (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.PaginatedMealCategoryQuerySchema,
}), inventoryController.getTabeDataMealCategoryController);
inventoryRouter.get("/inventory-meal-category/get-all", inventoryController.getAllMealCategoryOptionsController);
inventoryRouter.get("/inventory-items/get-options", inventoryController.getItemOptionsController);
inventoryRouter.get("/inventory-items/item/:id", (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.getItemByIdController);
inventoryRouter.get("/inventory-meal-plan-meals/macro/:id", (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.getMealPlanMacrosByIdController);
inventoryRouter.get("/inventory-meal-plan-meals/macros", (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.MacrosByMealIdQuerySchema,
}), inventoryController.getMacrosPerMealIdController);
inventoryRouter.get("/inventory-meals/get-options", (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.MealOptionsQuerySchema,
}), inventoryController.getMealOptionsController);
inventoryRouter.get("/kitchen-stock/aggregate", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.AggregatedIngredientSchema,
}), kitchenStockController.aggregateKitchenIngredientController);
//Post
inventoryRouter.post("/inventory-items/create", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.CreateItemSchema,
}), inventoryController.createItemController);
inventoryRouter.post("/inventory-meals/create", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.CreateMealSchema,
}), inventoryController.createMealController);
inventoryRouter.post("/inventory-meal-category", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.CreateMealCategorySchema,
}), inventoryController.createMealCategoryController);
inventoryRouter.post("/inventory-meal-plan-meals/assign-macros", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.CreateMealPlanMealSchema,
}), inventoryController.assignMacrosMealPlanMeal);
inventoryRouter.post("/kitchen-stock/deduct", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.DeductKitchenStockSchema,
}), kitchenStockController.duductEndOfDayKitchenStockController);
// Stock Adjustment
inventoryRouter.post("/inventory-items/stock-adjustment", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.StockAdjustmentSchema,
}), inventoryController.adjustStockController);
//Update
inventoryRouter.patch("/inventory-items/:id/update", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.UpdateItemSchema,
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.updateItemController);
inventoryRouter.patch("/inventory-meals/:id/update", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.UpdateMealSchema,
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.updateMealController);
inventoryRouter.patch("/inventory-meal-category/:id", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.UpdateMealCategorySchema,
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.updateMealCategoryController);
inventoryRouter.patch("/inventory-meal-plan-meals/macro/:id", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.UpdateMealPlanMealSchema,
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.updateMacrosController);
//! need to make sure that you cannot delete items that is used by meal library
//Soft delete
inventoryRouter.patch("/inventory-items/:id/delete", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.deleteItemController);
inventoryRouter.patch("/inventory-meals/:id/delete", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.deleteMealAndCascadeMacrosController);
// Hard Delete
inventoryRouter.delete("/inventory-meal-category/:id/delete", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), inventoryController.deleteMealCategoryController);
// ============================================
// NEW: STOCK ALERT & FORECAST ROUTES
// ============================================
/**
 * Stock Notifications Endpoints
 * For managing low-stock alerts
 */
inventoryRouter.post("/notifications/check", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), stockAlertController.manualStockCheck);
/**
 * Two-Week Forecast Endpoints
 * For viewing future demand and reorder recommendations
 */
inventoryRouter.get("/forecast", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), stockAlertController.getAllForecasts);
inventoryRouter.get("/forecast/stock-summary", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.StockAlertSummarySchema,
}), stockAlertController.getStockAlertSummaryController);
inventoryRouter.get("/forecast/:itemId", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), stockAlertController.getItemForecast);
inventoryRouter.get("/low-stock", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), stockAlertController.getLowStockItems);
// ============================================
// STOCK STATUS REPORT
// ============================================
inventoryRouter.get("/stock-status-report/download", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), stockAlertController.downloadStockStatusReport);
// ============================================
// PURCHASE REQUEST ROUTES
// ============================================
inventoryRouter.post("/purchase-requests/generate", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: inventory_schema_1.GeneratePurchaseRequestSchema,
}), purchaseRequestController.generatePurchaseRequest);
inventoryRouter.get("/purchase-requests", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    query: inventory_schema_1.PaginatedPurchaseRequestQuerySchema,
}), purchaseRequestController.getPurchaseRequests);
inventoryRouter.get("/purchase-requests/:id", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), purchaseRequestController.getPurchaseRequestById);
inventoryRouter.patch("/purchase-requests/:id/status", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
    body: inventory_schema_1.UpdatePurchaseRequestStatusSchema,
}), purchaseRequestController.updatePurchaseRequestStatus);
inventoryRouter.patch("/purchase-requests/:id/items", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
    body: inventory_schema_1.UpdatePurchaseRequestItemsSchema,
}), purchaseRequestController.updateDraftItems);
exports.default = inventoryRouter;
