import { Router } from "express";
import {
  createMealPlanController,
  getMealPlanCategoryByIdController,
  getMealPlanCategoryController,
} from "../controllers/meal-plan.category.controller";

const mealPlanCategoryRouter = Router();

//Post
mealPlanCategoryRouter.post("/meal-plan-categories", createMealPlanController);

//Get
mealPlanCategoryRouter.get(
  "/meal-plan-categories",
  getMealPlanCategoryController
);
mealPlanCategoryRouter.get(
  "/meal-plan-categories/:id",
  getMealPlanCategoryByIdController
);

export default mealPlanCategoryRouter;
