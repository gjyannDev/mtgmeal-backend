import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import AddressModel from "../models/address.model";
import { IAddressDocument } from "../types/user.types";

export default class AddressRepository extends BaseRepository<IAddressDocument> {
  constructor(model: Model<IAddressDocument> = AddressModel) {
    super(model);
  }
}
