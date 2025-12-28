import {
  FindAllDataInCollectionParams,
  FindByIdParams,
} from "@/shared/types/db-types";
import { SortOrder } from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import {
  MealPlanCategoryType,
  WeeklyMenuValueTypes,
} from "../meal.plan.schema";
import {
  IMealPlanCategoryDocument,
  IWeeklyMenuDocument,
} from "../types/meal.plan.types";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";

export default class MealPlanService {
  private readonly mealPlanCategoryCrud: BaseService<IMealPlanCategoryDocument>;
  private readonly weeklyMenuCrud: BaseService<IWeeklyMenuDocument>;

  constructor(
    private readonly mealPlanRepository: MealPlanRepository,
    private readonly weeklyMenuRepository: WeeklyMenuRepository
  ) {
    this.mealPlanCategoryCrud = new BaseService<IMealPlanCategoryDocument>(
      mealPlanRepository
    );
    this.weeklyMenuCrud = new BaseService<IWeeklyMenuDocument>(
      weeklyMenuRepository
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

  createWeeklyMenu = async (data: WeeklyMenuValueTypes) => {
    const filter = {
      mealPlanId: data.mealPlanId,
      weekStart: data.weekStart,
    };
    const update = {
      $set: {
        mealPlanId: data.mealPlanId,
        weekStart: data.weekStart,
        weekEnd: data.weekEnd,
        days: data.days,
      },
      $setOnInsert: { status: "draft" },
    };

    const weeklyMenu = await this.weeklyMenuRepository.createWeeklyMenu({
      filter,
      update,
    });

    return {
      weeklyMenu,
    };
  };
}
