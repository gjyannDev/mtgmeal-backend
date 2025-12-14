import { ClientSession, FilterQuery, Model, UpdateQuery } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Subscription from "../models/subscription.model";
import { ISubscriptionDocument } from "../types/orders.types";

export default class SubscriptionRepository extends BaseRepository<ISubscriptionDocument> {
  constructor(model: Model<ISubscriptionDocument> = Subscription) {
    super(model);
  }

  updateOrCreateSubscription = async (
    filter: FilterQuery<ISubscriptionDocument>,
    update: UpdateQuery<ISubscriptionDocument>,
    session: ClientSession
  ) => {
    return await this.findOrCreate(filter, update, session);
  };
}
