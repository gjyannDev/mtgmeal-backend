import { ClientSession } from "mongoose";
import Subscription from "../models/subscription.model";

export class SubscriptionRepository {
  static async upsertSubscription(
    filter: any,
    update: any,
    session: ClientSession
  ) {
    return await Subscription.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    }).exec();
  }
}
