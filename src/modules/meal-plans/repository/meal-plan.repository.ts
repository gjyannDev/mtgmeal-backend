import mongoose, {
  ClientSession,
  FilterQuery,
  Model,
  SortOrder,
} from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import { MealPlanCategoryType } from "../meal-plan.schema";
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

  getAllMealPlanCategories = async (
    filter: FilterQuery<Document> = {},
    options?: {
      sort?: Record<string, SortOrder>;
      session?: ClientSession;
      lean?: boolean;
      select?: string | string[] | Record<string, 0 | 1>;
    }
  ) => {
    return this.findAllDataInCollection(filter, options);
  };

  getMealPlanCategoryById = async (
    id: string | mongoose.Types.ObjectId,
    options?: { lean?: boolean }
  ) => {
    return this.findById(id, options)
  };
}
