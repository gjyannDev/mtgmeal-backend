"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const subscription_model_1 = __importDefault(require("../models/subscription.model"));
const orders_types_1 = require("../types/orders.types");
class SubscriptionRepository extends BaseRepository_1.default {
    constructor(model = subscription_model_1.default) {
        super(model);
        this.updateOrCreateSubscription = async ({ filter, update, session, }) => {
            return await this.findOrCreate({ filter, update, session });
        };
        /**
         * Count active subscriptions grouped by their start-date week (Monday).
         * Only counts subscriptions with status "active" whose startDate >= the
         * provided `fromDate`.
         */
        this.countActiveSubscriptionsByWeek = async (fromDate) => {
            return this.model.aggregate([
                {
                    $match: {
                        subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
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
}
exports.default = SubscriptionRepository;
