import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import { IWeeklyMenuDocument } from "@/modules/meal-plans/types/meal.plan.types";
import WeeklyMenuModel from "@/modules/meal-plans/models/weekly.menu.model";
import {
  FindByIdAndUpdateParams,
  FindOneAndUpdateParams,
} from "@/shared/types/db-types";

export default class WeeklyMenuRepository extends BaseRepository<IWeeklyMenuDocument> {
  constructor(model: Model<IWeeklyMenuDocument> = WeeklyMenuModel) {
    super(model);
  }

  createWeeklyMenu = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<IWeeklyMenuDocument>) => {
    return await this.findOrCreate({ filter, update, session });
  };
}
