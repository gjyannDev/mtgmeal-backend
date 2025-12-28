import response from "@/utils/response.utils";
import AppErrorCode from "../../../constants/appErrorCode";
import { NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import MealPlanCategoryService from "../services/meal.plan.services";

export default class MealPlanController {
  constructor(
    private readonly mealPlanCategoryService: MealPlanCategoryService
  ) {}

  createMealPlanController = catchErrors(async (req, res) => {
    const { mealPlan, created } =
      await this.mealPlanCategoryService.createMealPlanCategory(req.body);
    logger.info(
      "Processed meal plan category creation mealPlan=%s created=%d",
      mealPlan?.id,
      created
    );

    return response.ok(res, mealPlan);
  });

  getMealPlanCategoryController = catchErrors(async (req, res) => {
    const categories =
      await this.mealPlanCategoryService.getAllMealPlanCategories({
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

    const options = {
      lean: true,
    };

    const meal_plan =
      await this.mealPlanCategoryService.getMealPlanCategoryById({
        id,
        options,
      });
    appAssert(
      meal_plan,
      NOT_FOUND,
      "Meal plan category not found",
      AppErrorCode.MealPlanDoesNotExist
    );

    return response.ok(res, meal_plan);
  });

  getAllMealPlanCategoryOptionsController = catchErrors(async (req, res) => {
    const options = {
      select: "createdAt _id mealPlanName",
    };

    const category_options =
      await this.mealPlanCategoryService.getAllMealPlanOptions({
        filter: {},
        options,
      });
    appAssert(
      category_options,
      NOT_FOUND,
      "Meal plan category options not found"
    );

    return response.ok(res, category_options);
  });

  createWeeklyMenuController = catchErrors(async (req, res) => {
    const data = req.body;

    const { weeklyMenu } = await this.mealPlanCategoryService.createWeeklyMenu(
      data
    );
    logger.info(
      "Processed weekly menu creation weeklyMenu=%s",
      weeklyMenu?.id
    );

    return response.created(res, weeklyMenu);
  });
}
