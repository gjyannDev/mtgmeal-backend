import { IMealPlanMealDocument } from "@/modules/inventory/types/inventory.types";
import MealPlanMealModel from "@/modules/meal-plans/models/meal-plan.meal.model";
import BaseRepository from "@/shared/BaseRepository";
import { Model } from "mongoose";

export default class MealPlanMealRespository extends BaseRepository<IMealPlanMealDocument> {
  constructor(model: Model<IMealPlanMealDocument> = MealPlanMealModel) {
    super(model);
  }
}
