import { CREATED } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { MealPlanCategorySchema } from "../meal-plan.schema";
import { createMealPlanCategory } from "../services/meal-plan.category.services";

export const createMealPlanController = catchErrors(async (req, res) => {
  const request_body = MealPlanCategorySchema.parse(req.body);

  const meal_plan_category = await createMealPlanCategory(request_body);

  return res.status(CREATED).json({
    success: true,
    data: meal_plan_category,
  });
});
