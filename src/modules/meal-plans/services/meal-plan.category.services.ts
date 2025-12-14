import mongoose, { SortOrder } from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import { MealPlanCategoryType } from "../meal-plan.schema";
import MealPlanCategoryModel from "../models/meal-plan.category.model";
import MealPlanRepository from "../repository/meal-plan.repository";
import { IMealPlanCategoryDocument } from "../types/meal-plan.category.types";

export default class MealPlanService {
  private readonly userBaseService = new BaseService<IMealPlanCategoryDocument>(
    new MealPlanRepository()
  );

  constructor(private readonly mealPlanRepository = new MealPlanRepository()) {}

  createMealPlanCategory = async (data: MealPlanCategoryType) => {
    const isNameExisting = await this.mealPlanRepository.isMealPlanExisting({
      mealPlanName: data.mealPlanName,
    });
    appAssert(
      !isNameExisting,
      CONFLICT,
      "Meal Plan Name Already Exist.",
      AppErrorCode.MealPlanNameExist
    );

    const meal_plan = await this.mealPlanRepository.createMealPlan(data);

    const created = meal_plan
      ? meal_plan.createdAt.getTime() === meal_plan.updatedAt.getTime()
      : false;

    return {
      meal_plan,
      created,
    };
  };

  getAllMealPlanCategories = async (options: {
    select: string | string[] | Record<string, 0 | 1>;
    sort: Record<string, SortOrder>;
  }) => {
    return await this.mealPlanRepository.getAllMealPlanCategories({}, options);
  };

  getMealPlanCategoryById = async (
    id: string | mongoose.Types.ObjectId,
    options?: { lean?: boolean }
  ) => {
    return await this.mealPlanRepository.getMealPlanCategoryById(id, options);
  };
}
