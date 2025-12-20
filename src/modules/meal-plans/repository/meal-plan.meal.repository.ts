import { MealPlanMealValueType } from "@/modules/inventory/inventory.schema";
import MealPlanMealModel from "@/modules/meal-plans/models/meal-plan.meal.model";
import { IMealPlanMealDocument } from "@/modules/meal-plans/types/meal-plan.category.types";
import BaseRepository from "@/shared/BaseRepository";
import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import { Model } from "mongoose";

export default class MealPlanMealRespository extends BaseRepository<IMealPlanMealDocument> {
  constructor(model: Model<IMealPlanMealDocument> = MealPlanMealModel) {
    super(model);
  }

  async upsertByPlanAndMeal({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<IMealPlanMealDocument>) {
    return this.findOrCreate({ filter, update, session });
  }
}
