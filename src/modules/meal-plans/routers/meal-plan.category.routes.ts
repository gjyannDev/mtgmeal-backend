import { Router } from "express";
import MealPlanController from "../controllers/meal-plan.category.controller";
import MealPlanService from "../services/meal-plan.category.services";

const mealPlanCategoryRouter = Router();

const mealPlanService = new MealPlanService();
const mealPlanController = new MealPlanController(mealPlanService);

//Post
mealPlanCategoryRouter.post(
  "/meal-plan-categories",
  mealPlanController.createMealPlanController
);

//Get
mealPlanCategoryRouter.get(
  "/meal-plan-categories",
  mealPlanController.getMealPlanCategoryController
);
mealPlanCategoryRouter.get(
  "/meal-plan-categories/:id",
  mealPlanController.getMealPlanCategoryByIdController
);

export default mealPlanCategoryRouter;
