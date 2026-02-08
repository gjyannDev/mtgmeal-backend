"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const subscription_model_1 = __importDefault(require("../models/subscription.model"));
class SubscriptionRepository extends BaseRepository_1.default {
    constructor(model = subscription_model_1.default) {
        super(model);
        this.updateOrCreateSubscription = async ({ filter, update, session, }) => {
            return await this.findOrCreate({ filter, update, session });
        };
    }
}
exports.default = SubscriptionRepository;
