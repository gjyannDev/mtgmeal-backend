import mongoose, {
  ClientSession,
  FilterQuery,
  Model,
  QueryOptions,
  UpdateQuery,
} from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import { FindByIdAndUpdateParams } from "../../../shared/types/db-types";
import AddressModel from "../models/address.model";
import { IAddressDocument } from "../types/user.types";

export default class AddressRepository extends BaseRepository<IAddressDocument> {
  constructor(model: Model<IAddressDocument> = AddressModel) {
    super(model);
  }

  getAllAddress = async (
    userId: string | mongoose.Types.ObjectId,
    sort: Partial<Record<keyof IAddressDocument, 1 | -1>> = {
      isDefault: -1,
      updatedAt: -1,
    }
  ) => {
    return this.model.find({ userId }).sort(sort).lean();
  };

  createAddress = async (
    addressData: Partial<IAddressDocument>,
    session?: ClientSession
  ) => {
    return this.create(addressData, session);
  };

  updateAddressIsDefaultToFalse = async (
    filter: FilterQuery<IAddressDocument>,
    update: UpdateQuery<IAddressDocument>,
    session?: ClientSession
  ) => {
    return this.updateMany(filter, update, session);
  };

  setDefaultAddress = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IAddressDocument>) => {
    return this.findByIdAndUpdate({ id, update, options });
  };
}
