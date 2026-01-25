import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import UserRecommendationModel from "../models/user-recommendation.model";
import {
  IUserRecommendationDocument,
  IUserRecommendation,
} from "../types/ai-recommendation.types";
import mongoose from "mongoose";

export default class UserRecommendationRepository extends BaseRepository<IUserRecommendationDocument> {
  constructor(
    model: Model<IUserRecommendationDocument> = UserRecommendationModel,
  ) {
    super(model);
  }

  createRecommendation = async (
    data: Omit<IUserRecommendation, "_id">,
    session?: ClientSession,
  ) => {
    return this.create(data as Partial<IUserRecommendationDocument>, session);
  };

  findByUserId = async (userId: mongoose.Types.ObjectId) => {
    return this.model
      .find({ userId })
      .sort({ createdAt: -1 })
      .populate("recommendedMealPlanId");
  };

  findLatestByUserId = async (userId: mongoose.Types.ObjectId) => {
    return this.model
      .findOne({ userId })
      .sort({ createdAt: -1 })
      .populate("recommendedMealPlanId");
  };
}
