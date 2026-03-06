import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import PurchaseRequestModel from "../models/purchase-request.model";
import { IPurchaseRequestDocument } from "../types/purchase-request.types";

export default class PurchaseRequestRepository extends BaseRepository<IPurchaseRequestDocument> {
  constructor(model: Model<IPurchaseRequestDocument> = PurchaseRequestModel) {
    super(model);
  }
}
