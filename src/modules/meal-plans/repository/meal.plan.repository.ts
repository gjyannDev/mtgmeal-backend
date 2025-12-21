import {
  FindAllDataInCollectionParams,
  FindByIdParams,
} from "@/shared/types/db-types";
import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import MealPlanCategoryModel from "../models/meal-plan.category.model";
import { IMealPlanCategoryDocument } from "../types/meal-plan.category.types";

export default class MealPlanRepository extends BaseRepository<IMealPlanCategoryDocument> {
  constructor(model: Model<IMealPlanCategoryDocument> = MealPlanCategoryModel) {
    super(model);
  }

  isMealPlanExisting = async (filter: { mealPlanName: string }) => {
    return this.findOne({ filter });
  };

  createMealPlan = async (
    data: Partial<IMealPlanCategoryDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };

  getAllMealPlanCategories = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IMealPlanCategoryDocument>) => {
    return this.findAllDataInCollection({ filter, options });
  };

  getMealPlanCategoryById = async ({
    id,
    options,
  }: FindByIdParams<IMealPlanCategoryDocument>) => {
    return this.findById({ id, options });
  };
}
