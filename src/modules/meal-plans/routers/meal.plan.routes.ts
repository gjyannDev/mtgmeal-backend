import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import MealPlanController from "../controllers/meal-plan.category.controller";
import { CreateMealPlanCategorySchema } from "../meal-plan.schema";
import MealPlanService from "../services/meal.plan.services";

const mealPlanRouter = Router();

const mealPlanRepository = new MealPlanRepository();

const mealPlanService = new MealPlanService(mealPlanRepository);
const mealPlanController = new MealPlanController(mealPlanService);

//Post
mealPlanRouter.post(
  "/meal-plan-categories/create",
  validateRequest({
    body: CreateMealPlanCategorySchema,
  }),
  mealPlanController.createMealPlanController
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
