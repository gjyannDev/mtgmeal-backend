import { ClientSession, FilterQuery, Model, UpdateQuery } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Order from "../models/order.model";
import { IOrderDocument } from "../types/orders.types";

export default class OrderRepository extends BaseRepository<IOrderDocument> {
  constructor(model: Model<IOrderDocument> = Order) {
    super(model);
  }

  updateOrCreateOrders = async (
    filter: FilterQuery<IOrderDocument>,
    update: UpdateQuery<IOrderDocument>,
    session: ClientSession
  ) => {
    return await this.findOrCreate(filter, update, session);
  };
}
