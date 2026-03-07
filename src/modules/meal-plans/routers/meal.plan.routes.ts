import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import MealPlanController from "../controllers/meal.plan.controller";
import {
  CreateMealPlanCategorySchema,
  CreateWeeklyMenuSchema,
  FullUpdateWeeklyMenuSchema,
  PaginatedWeeklyMenuQuerySchema,
  UpdateMealPlanCategorySchema,
  UpdateWeeklyMenuValueTypes,
  ChatbotQuestionSchema,
} from "../meal.plan.schema";
import MealPlanService from "../services/meal.plan.services";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import { ParamsIdSchema } from "@/shared/schema/common.schema";

const mealPlanRouter = Router();

const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();

const mealPlanService = new MealPlanService(
  mealPlanRepository,
  weeklyMenuRepository,
);
const mealPlanController = new MealPlanController(mealPlanService);

//Post
mealPlanRouter.post(
  "/meal-plan-categories/create",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateMealPlanCategorySchema,
  }),
  mealPlanController.createMealPlanController,
);
mealPlanRouter.post(
  "/weekly-menu",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: CreateWeeklyMenuSchema,
  }),
  mealPlanController.createWeeklyMenuController,
);

//Patch
mealPlanRouter.patch(
  "/meal-plan-categories/:id/update",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateMealPlanCategorySchema,
    params: ParamsIdSchema,
  }),
  mealPlanController.updateMealPlanCategoryController,
);
mealPlanRouter.patch(
  "/meal-plan-categories/:id/delete",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  mealPlanController.deleteMealPlanCategoryController,
);
mealPlanRouter.patch(
  "/weekly-menu/:id",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: UpdateWeeklyMenuValueTypes,
    params: ParamsIdSchema,
  }),
  mealPlanController.updateWeeklyMenuController,
);
mealPlanRouter.patch(
  "/weekly-menu/:id/full-update",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    body: FullUpdateWeeklyMenuSchema,
    params: ParamsIdSchema,
  }),
  mealPlanController.fullUpdateWeeklyMenuController,
);

//Get
mealPlanRouter.get(
  "/meal-plan-categories/get-all",
  mealPlanController.getMealPlanCategoryController,
);
mealPlanRouter.get(
  "/meal-plan-categories/get-options",
  mealPlanController.getAllMealPlanCategoryOptionsController,
);
mealPlanRouter.get(
  "/meal-plan-categories/:id",
  mealPlanController.getMealPlanCategoryByIdController,
);
mealPlanRouter.get(
  "/weekly-menu/menus",
  validateRequest({
    query: PaginatedWeeklyMenuQuerySchema,
  }),
  mealPlanController.getWeeklyMenuTableDataController,
);
mealPlanRouter.get(
  "/weekly-menu/:id",
  validateRequest({
    params: ParamsIdSchema,
  }),
  mealPlanController.getWeeklyMenuByIdController,
);

//Soft delete
mealPlanRouter.patch(
  "/weekly-menu/:id/deleted",
  authenticate,
  requireRole(UserRole.Admin, UserRole.Kitchen),
  validateRequest({
    params: ParamsIdSchema,
  }),
  mealPlanController.deleteWeeklyMenuController,
);

//Testing
mealPlanRouter.get(
  "/weekly-menu/day-slots",
  mealPlanController.getPublishedDaySlotsController,
);

// Chatbot
mealPlanRouter.post(
  "/chatbot/ask",
  validateRequest({
    body: ChatbotQuestionSchema,
  }),
  mealPlanController.chatbotQuestionController,
);

export default mealPlanRouter;
