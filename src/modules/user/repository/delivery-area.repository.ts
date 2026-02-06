import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import DeliveryArea from "../models/delivery-area.model";
import { IDeliveryAreaDocument } from "../types/user.types";

export default class DeliveryAreaRepository extends BaseRepository<IDeliveryAreaDocument> {
  constructor(model: Model<IDeliveryAreaDocument> = DeliveryArea) {
    super(model);
  }
}
