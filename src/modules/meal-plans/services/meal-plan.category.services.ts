import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import { MealPlanCategoryType } from "../meal-plan.schema";
import MealPlanCategoryModel from "../models/meal-plan.category.model";

export const createMealPlanCategory = async (data: MealPlanCategoryType) => {
  const isNameExisting = await MealPlanCategoryModel.findOne({
    mealPlanName: data.mealPlanName,
  });
  appAssert(
    !isNameExisting,
    CONFLICT,
    "Meal Plan Name Already Exist.",
    AppErrorCode.MealPlanNameExist
  );

  const meal_plan = await MealPlanCategoryModel.create(data);

  return meal_plan;
};
