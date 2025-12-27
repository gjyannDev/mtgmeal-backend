import MealCategoryModel from "@/modules/inventory/models/meals.category.model";
import { IMealCategoryDocument } from "@/modules/inventory/types/inventory.types";
import BaseRepository from "@/shared/BaseRepository";
import { ClientSession, Model } from "mongoose";

export default class MealCategoryRepository extends BaseRepository<IMealCategoryDocument> {
  constructor(model: Model<IMealCategoryDocument> = MealCategoryModel) {
    super(model);
  }

  isMealCategoryExisting = async (filter: { name: string }) => {
    return this.findOne({ filter });
  };

  createMealCategory = async (
    data: Partial<IMealCategoryDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };
}
