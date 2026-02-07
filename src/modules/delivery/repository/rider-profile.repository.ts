import { FilterQuery, Model, QueryOptions, UpdateQuery } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import RiderProfile from "../models/rider-profile.model";
import { IRiderProfileDocument } from "../types/delivery-task.types";

export default class RiderProfileRepository extends BaseRepository<IRiderProfileDocument> {
  constructor(model: Model<IRiderProfileDocument> = RiderProfile) {
    super(model);
  }

  /**
   * Find one rider profile and update
   */
  async findOneAndUpdate({
    filter,
    update,
    options,
  }: {
    filter: FilterQuery<IRiderProfileDocument>;
    update: UpdateQuery<IRiderProfileDocument>;
    options?: QueryOptions;
  }) {
    return this.model.findOneAndUpdate(filter, update, {
      new: true,
      ...options,
    });
  }
}
