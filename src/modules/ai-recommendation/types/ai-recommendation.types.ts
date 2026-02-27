import mongoose, { Document, Model } from "mongoose";

// Health Profile Types
export enum GenderEnum {
  Male = "male",
  Female = "female",
  Other = "other",
}

export enum ActivityLevelEnum {
  Sedentary = "sedentary",
  LightlyActive = "lightly_active",
  ModeratelyActive = "moderately_active",
  VeryActive = "very_active",
  ExtraActive = "extra_active",
}

export enum FitnessGoalEnum {
  WeightLoss = "weight_loss",
  MuscleGain = "muscle_gain",
  Maintenance = "maintenance",
  ImproveHealth = "improve_health",
  IncreaseEnergy = "increase_energy",
}

export type Gender = `${GenderEnum}`;
export type ActivityLevel = `${ActivityLevelEnum}`;
export type FitnessGoal = `${FitnessGoalEnum}`;

export interface IHealthProfile {
  height: number; // in cm
  weight: number; // in kg
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietaryRestrictions?: string;
  allergyTags?: string[];
  dietaryFlags?: string[];
  exclusionNotes?: string;
}

// User Recommendation Types
export interface IUserRecommendation {
  userId: mongoose.Types.ObjectId;
  recommendedMealPlanId: mongoose.Types.ObjectId;
  recommendedMealPlanName: string;
  explanation: string;
  healthProfileSnapshot: IHealthProfile;
}

export interface IUserRecommendationMethods {}

export interface IUserRecommendationDocument
  extends IUserRecommendation, Document, IUserRecommendationMethods {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserRecommendationModel extends Model<
  IUserRecommendationDocument,
  {},
  IUserRecommendationMethods
> {}

// API Request/Response Types
export interface SaveHealthProfileParams {
  userId: mongoose.Types.ObjectId;
  healthProfile: IHealthProfile;
}

export interface GenerateRecommendationParams {
  userId: mongoose.Types.ObjectId;
  healthProfile: IHealthProfile;
}

export interface RecommendationResult {
  recommendedMealPlanId: string;
  recommendedMealPlanName: string;
  explanation: string;
}
