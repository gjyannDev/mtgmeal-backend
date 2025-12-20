import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Subscription from "../models/subscription.model";
import { ISubscriptionDocument } from "../types/orders.types";

export default class SubscriptionRepository extends BaseRepository<ISubscriptionDocument> {
  constructor(model: Model<ISubscriptionDocument> = Subscription) {
    super(model);
  }

  updateOrCreateSubscription = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<ISubscriptionDocument>) => {
    return await this.findOrCreate({ filter, update, session });
  };
}
