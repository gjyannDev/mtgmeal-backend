import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import MealPlanController from "../controllers/meal.plan.controller";
import {
  CreateMealPlanCategorySchema,
  CreateWeeklyMenuSchema,
} from "../meal.plan.schema";
import MealPlanService from "../services/meal.plan.services";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";

const mealPlanRouter = Router();

const mealPlanRepository = new MealPlanRepository();
const weeklyMenuRepository = new WeeklyMenuRepository();

const mealPlanService = new MealPlanService(
  mealPlanRepository,
  weeklyMenuRepository
);
const mealPlanController = new MealPlanController(mealPlanService);

//Post
mealPlanRouter.post(
  "/meal-plan-categories/create",
  validateRequest({
    body: CreateMealPlanCategorySchema,
  }),
  mealPlanController.createMealPlanController
);
mealPlanRouter.post(
  "/weekly-menu",
  validateRequest({
    body: CreateWeeklyMenuSchema,
  }),
  mealPlanController.createWeeklyMenuController
);

//Get
mealPlanRouter.get(
  "/meal-plan-categories/get-all",
  mealPlanController.getMealPlanCategoryController
);
mealPlanRouter.get(
  "/meal-plan-categories/get-options",
  mealPlanController.getAllMealPlanCategoryOptionsController
);
mealPlanRouter.get(
  "/meal-plan-categories/:id",
  mealPlanController.getMealPlanCategoryByIdController
);

export default mealPlanRouter;
