import {
  FindAllDataInCollectionParams,
  FindByIdParams,
} from "@/shared/types/db-types";
import mongoose, { SortOrder } from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import { MealPlanCategoryType } from "../meal-plan.schema";
import mealPlanCategoryRepository from "../repository/meal.plan.repository";
import { IMealPlanCategoryDocument } from "../types/meal-plan.category.types";

export default class MealPlanService {
  private readonly mealPlanCategoryCrud: BaseService<IMealPlanCategoryDocument>;

  constructor(private readonly mealPlanRepository: mealPlanCategoryRepository) {
    this.mealPlanCategoryCrud = new BaseService<IMealPlanCategoryDocument>(
      mealPlanRepository
    );
  }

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

    const mealPlan = await this.mealPlanRepository.createMealPlan(data);

    const created = mealPlan
      ? mealPlan.createdAt.getTime() === mealPlan.updatedAt.getTime()
      : false;

    return {
      mealPlan,
      created,
    };
  };

  getAllMealPlanCategories = async (options: {
    select: string | string[] | Record<string, 0 | 1>;
    sort: Record<string, SortOrder>;
  }) => {
    return await this.mealPlanRepository.getAllMealPlanCategories({
      filter: {},
      options,
    });
  };

  getMealPlanCategoryById = async ({
    id,
    options,
  }: FindByIdParams<IMealPlanCategoryDocument>) => {
    return await this.mealPlanRepository.getMealPlanCategoryById({
      id,
      options,
    });
  };

  getAllMealPlanOptions = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IMealPlanCategoryDocument>) => {
    return this.mealPlanCategoryCrud.findAllDataInCollection({
      filter,
      options,
    });
  };
}
