import { FindOneAndUpdateParams } from "@/shared/types/db-types";
import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import Subscription from "../models/subscription.model";
import {
  ISubscriptionDocument,
  SubscriptionStatus,
} from "../types/orders.types";

export type WeeklySubscriptionCount = {
  weekStart: string;
  count: number;
};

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

  /**
   * Count active subscriptions grouped by their start-date week (Monday).
   * Only counts subscriptions with status "active" whose startDate >= the
   * provided `fromDate`.
   */
  countActiveSubscriptionsByWeek = async (
    fromDate: Date,
  ): Promise<WeeklySubscriptionCount[]> => {
    return this.model.aggregate([
      {
        $match: {
          subscriptionStatus: SubscriptionStatus.Active,
          startDate: { $gte: fromDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$startDate" },
          },
          count: { $sum: "$quantity" },
        },
      },
      {
        $project: {
          _id: 0,
          weekStart: "$_id",
          count: 1,
        },
      },
      { $sort: { weekStart: 1 } },
    ]);
  };
}
