import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Order from "../models/order.model";
import { IOrderDocument } from "../types/orders.types";

export default class OrderRepository extends BaseRepository<IOrderDocument> {
  constructor(model: Model<IOrderDocument> = Order) {
    super(model);
  }

  updateOrCreateOrders = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<IOrderDocument>) => {
    return await this.findOrCreate({ filter, update, session });
  };
}
