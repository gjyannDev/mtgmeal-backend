import { FindAllDataInCollectionParams } from "@/shared/types/db-types";
import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import DeliveryArea from "../models/delivery-area.model";
import { IDeliveryAreaDocument } from "../types/user.types";

export default class DeliveryAreaRepository extends BaseRepository<IDeliveryAreaDocument> {
  constructor(model: Model<IDeliveryAreaDocument> = DeliveryArea) {
    super(model);
  }

  getAllDeliveryArea = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IDeliveryAreaDocument>) => {
    return this.findAllDataInCollection({ filter, options });
  };

  createDeliveryArea = async (
    data: Partial<IDeliveryAreaDocument>,
    session?: ClientSession,
  ) => {
    return this.create(data, session);
  };

  getDeliveryAreaById = async (id: string) => {
    return this.findById({ id, options: { lean: true } });
  };

  updateDeliveryArea = async (
    id: string,
    data: Partial<IDeliveryAreaDocument>,
    session?: ClientSession,
  ) => {
    const options = session ? { new: true, session } : { new: true };
    return this.model.findByIdAndUpdate(id, { $set: data }, options);
  };

  deleteDeliveryArea = async (id: string, session?: ClientSession) => {
    const options = session ? { session } : {};
    return this.model.findByIdAndDelete(id, options);
  };

  checkAreaNameExists = async (areaName: string, excludeId?: string) => {
    const filter: Record<string, unknown> = { areaName };
    if (excludeId) {
      filter._id = { $ne: excludeId };
    }
    return this.model.findOne(filter).lean();
  };
}
