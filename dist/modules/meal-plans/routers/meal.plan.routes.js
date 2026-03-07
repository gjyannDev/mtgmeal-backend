"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const meal_plan_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/meal.plan.repository"));
const express_1 = require("express");
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const meal_plan_controller_1 = __importDefault(require("../controllers/meal.plan.controller"));
const meal_plan_schema_1 = require("../meal.plan.schema");
const meal_plan_services_1 = __importDefault(require("../services/meal.plan.services"));
const weekly_menu_repository_1 = __importDefault(require("../../../modules/meal-plans/repository/weekly.menu.repository"));
const common_schema_1 = require("../../../shared/schema/common.schema");
const mealPlanRouter = (0, express_1.Router)();
const mealPlanRepository = new meal_plan_repository_1.default();
const weeklyMenuRepository = new weekly_menu_repository_1.default();
const mealPlanService = new meal_plan_services_1.default(mealPlanRepository, weeklyMenuRepository);
const mealPlanController = new meal_plan_controller_1.default(mealPlanService);
//Post
mealPlanRouter.post("/meal-plan-categories/create", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.CreateMealPlanCategorySchema,
}), mealPlanController.createMealPlanController);
mealPlanRouter.post("/weekly-menu", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.CreateWeeklyMenuSchema,
}), mealPlanController.createWeeklyMenuController);
//Patch
mealPlanRouter.patch("/meal-plan-categories/:id/update", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.UpdateMealPlanCategorySchema,
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.updateMealPlanCategoryController);
mealPlanRouter.patch("/meal-plan-categories/:id/delete", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.deleteMealPlanCategoryController);
mealPlanRouter.patch("/weekly-menu/:id", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.UpdateWeeklyMenuValueTypes,
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.updateWeeklyMenuController);
mealPlanRouter.patch("/weekly-menu/:id/full-update", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.FullUpdateWeeklyMenuSchema,
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.fullUpdateWeeklyMenuController);
//Get
mealPlanRouter.get("/meal-plan-categories/get-all", mealPlanController.getMealPlanCategoryController);
mealPlanRouter.get("/meal-plan-categories/get-options", mealPlanController.getAllMealPlanCategoryOptionsController);
mealPlanRouter.get("/meal-plan-categories/:id", mealPlanController.getMealPlanCategoryByIdController);
mealPlanRouter.get("/weekly-menu/menus", (0, validate_request_middleware_1.validateRequest)({
    query: meal_plan_schema_1.PaginatedWeeklyMenuQuerySchema,
}), mealPlanController.getWeeklyMenuTableDataController);
mealPlanRouter.get("/weekly-menu/:id", (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.getWeeklyMenuByIdController);
//Soft delete
mealPlanRouter.patch("/weekly-menu/:id/deleted", authenticate_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsIdSchema,
}), mealPlanController.deleteWeeklyMenuController);
//Testing
mealPlanRouter.get("/weekly-menu/day-slots", mealPlanController.getPublishedDaySlotsController);
// Chatbot
mealPlanRouter.post("/chatbot/ask", (0, validate_request_middleware_1.validateRequest)({
    body: meal_plan_schema_1.ChatbotQuestionSchema,
}), mealPlanController.chatbotQuestionController);
exports.default = mealPlanRouter;
