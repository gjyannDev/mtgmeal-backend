import mongoose, { Schema } from "mongoose";
import {
  ActivityLevelEnum,
  FitnessGoalEnum,
  GenderEnum,
  IUserRecommendationDocument,
  IUserRecommendationModel,
} from "../types/ai-recommendation.types";

const HealthProfileSnapshotSchema = new Schema(
  {
    height: { type: Number, required: true },
    weight: { type: Number, required: true },
    age: { type: Number, required: true },
    gender: {
      type: String,
      enum: Object.values(GenderEnum),
      required: true,
    },
    activityLevel: {
      type: String,
      enum: Object.values(ActivityLevelEnum),
      required: true,
    },
    fitnessGoal: {
      type: String,
      enum: Object.values(FitnessGoalEnum),
      required: true,
    },
    dietaryRestrictions: { type: String, default: "" },
  },
  { _id: false },
);

const UserRecommendationSchema = new Schema<
  IUserRecommendationDocument,
  IUserRecommendationModel
>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recommendedMealPlanId: {
      type: Schema.Types.ObjectId,
      ref: "Meal Plan Category",
      required: true,
    },
    recommendedMealPlanName: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
    healthProfileSnapshot: {
      type: HealthProfileSnapshotSchema,
      required: true,
    },
  },
  { timestamps: true },
);

const UserRecommendationModel = mongoose.model<
  IUserRecommendationDocument,
  IUserRecommendationModel
>("User Recommendation", UserRecommendationSchema);

export default UserRecommendationModel;
