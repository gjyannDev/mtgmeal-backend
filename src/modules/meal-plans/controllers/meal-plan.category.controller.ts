import AppErrorCode from "../../../constants/appErrorCode";
import { CREATED, NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import MealPlanService from "../services/meal-plan.category.services";

export default class MealPlanController {
  constructor(private readonly mealPlanService: MealPlanService) {}

  createMealPlanController = catchErrors(async (req, res) => {
    const { mealPlan, created } =
      await this.mealPlanService.createMealPlanCategory(req.body);
    logger.info(
      "Processed meal plan category creation mealPlan=%s created=%d",
      mealPlan?.id,
      created
    );

    return res.status(CREATED).json({
      success: true,
      data: mealPlan,
    });
  });

  getMealPlanCategoryController = catchErrors(async (req, res) => {
    const categories = await this.mealPlanService.getAllMealPlanCategories({
      select: "-__v -updatedAt -createdAt",
      sort: { createdAt: -1 },
    });

    return res.status(OK).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  });

  getMealPlanCategoryByIdController = catchErrors(async (req, res) => {
    const { id } = req.params;
    appAssert(id, NOT_FOUND, "Meal Plan ID is Required.");

    const meal_plan = await this.mealPlanService.getMealPlanCategoryById(id, {
      lean: true,
    });
    appAssert(
      meal_plan,
      NOT_FOUND,
      "Meal plan category not found",
      AppErrorCode.MealPlanDoesNotExist
    );

    return res.status(OK).json(meal_plan);
  });
}
