import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import UserRecommendationModel from "../models/user-recommendation.model";
import { IUserRecommendationDocument } from "../types/ai-recommendation.types";

export default class UserRecommendationRepository extends BaseRepository<IUserRecommendationDocument> {
  constructor(
    model: Model<IUserRecommendationDocument> = UserRecommendationModel,
  ) {
    super(model);
  }
}
