import AppErrorCode from "../../../constants/appErrorCode";
import {
  BAD_REQUEST,
  CREATED,
  NOT_FOUND,
  OK,
} from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import { MealPlanCategorySchema } from "../meal-plan.schema";
import MealPlanCategoryModel from "../models/meal-plan.category.model";
import MealPlanService from "../services/meal-plan.category.services";

export default class MealPlanController {
  constructor(private readonly mealPlanService: MealPlanService) {}

  createMealPlanController = catchErrors(async (req, res) => {
    const request_body = MealPlanCategorySchema.parse(req.body);

    const { meal_plan, created } =
      await this.mealPlanService.createMealPlanCategory(request_body);
    logger.info(
      "Processed meal plan category creation mealPlan=%s created=%d",
      meal_plan?.id,
      created
    );

    return res.status(CREATED).json({
      success: true,
      data: meal_plan,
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
