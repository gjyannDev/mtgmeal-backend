import { Router } from "express";
import { createMealPlanController } from "../controllers/meal-plan.category.controller";

const mealPlanCategoryRouter = Router();

//Post
mealPlanCategoryRouter.post("/meal-plan-categories", createMealPlanController)

//Get


export default mealPlanCategoryRouter;
