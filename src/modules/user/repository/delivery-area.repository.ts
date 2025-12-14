import { ClientSession, FilterQuery, Model, SortOrder } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import DeliveryArea from "../models/delivery-area.model";
import { IDeliveryAreaDocument } from "../types/user.types";

export default class DeliveryAreaRepository extends BaseRepository<IDeliveryAreaDocument> {
  constructor(model: Model<IDeliveryAreaDocument> = DeliveryArea) {
    super(model);
  }

  getAllDeliveryArea = async (
    filter: FilterQuery<IDeliveryAreaDocument> = {},
    options?: {
      sort?: Record<string, SortOrder>;
      session?: ClientSession;
      lean?: boolean;
      select?: string | string[] | Record<string, 0 | 1>;
    }
  ) => {
    return this.findAllDataInCollection(filter, options);
  };

  createDeliveryArea = async (
    data: Partial<IDeliveryAreaDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };
}
