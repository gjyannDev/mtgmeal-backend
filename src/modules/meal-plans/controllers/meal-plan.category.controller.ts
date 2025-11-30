import AppErrorCode from "../../../constants/appErrorCode";
import {
  BAD_REQUEST,
  CREATED,
  NOT_FOUND,
  OK,
} from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { MealPlanCategorySchema } from "../meal-plan.schema";
import MealPlanCategoryModel from "../models/meal-plan.category.model";
import { createMealPlanCategory } from "../services/meal-plan.category.services";

export const createMealPlanController = catchErrors(async (req, res) => {
  const request_body = MealPlanCategorySchema.parse(req.body);

  const meal_plan_category = await createMealPlanCategory(request_body);

  return res.status(CREATED).json({
    success: true,
    data: meal_plan_category,
  });
});

export const getMealPlanCategoryController = catchErrors(async (req, res) => {
  const categories = await MealPlanCategoryModel.find()
    .select("-__v -updatedAt -createdAt")
    .sort({ createdAt: -1 });

  return res.status(OK).json({
    success: true,
    count: categories.length,
    data: categories,
  });
});

export const getMealPlanCategoryByIdController = catchErrors(
  async (req, res) => {
    const { id } = req.params;
    appAssert(id, BAD_REQUEST, "Meal Plan ID is Required.");

    const meal_plan = await MealPlanCategoryModel.findById(id).lean();
    appAssert(
      meal_plan,
      NOT_FOUND,
      "Meal plan category not found",
      AppErrorCode.MealPlanDoesNotExist
    );

    return res.status(OK).json(meal_plan);
  }
);
