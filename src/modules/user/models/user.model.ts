import mongoose, { Schema } from "mongoose";
import { compareValue, hashValue } from "../../../utils/bcrypt.utils";
import { IUserDocument, IUserModel, UserRole } from "../types/user.types";
import {
  ActivityLevelEnum,
  FitnessGoalEnum,
  GenderEnum,
} from "../../ai-recommendation/types/ai-recommendation.types";

const HealthProfileSchema = new Schema(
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
    allergyTags: { type: [String], default: [] },
    dietaryFlags: { type: [String], default: [] },
    exclusionNotes: { type: String, default: "" },
  },
  { _id: false },
);

const userSchema = new Schema<IUserDocument, IUserModel>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    verified: { type: Boolean, required: true, default: false },
    role: {
      type: String,
      required: true,
      enum: Object.values(UserRole),
      default: UserRole.Customer,
    },
    healthProfile: {
      type: HealthProfileSchema,
      default: null,
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    isAnonymized: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.pre<IUserDocument>("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  this.password = await hashValue(this.password);
  next();
});

userSchema.methods.comparePassword = async function (val: string) {
  return compareValue(val, this.password);
};

userSchema.methods.omitPassword = function () {
  const { password, ...rest } = this.toObject();
  return rest;
};

const UserModel = mongoose.model<IUserDocument, IUserModel>("User", userSchema);

export default UserModel;
