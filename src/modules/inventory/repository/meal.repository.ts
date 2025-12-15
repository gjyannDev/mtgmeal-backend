import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import MealModel from "../models/meals.model";
import { IMealsDocument } from "../types/inventory.types";

export default class MealRepository extends BaseRepository<IMealsDocument> {
  constructor(model: Model<IMealsDocument> = MealModel) {
    super(model);
  }

  isMealExisting = async (filter: { mealName: string }) => {
    return this.findOne({ filter });
  };

  createMeal = async (
    data: Partial<IMealsDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session)
  };
}
