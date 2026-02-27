import mongoose, { Query } from "mongoose";
import {
  IMealPlanCategoryDocument,
  IMealPlanCategoryModel,
  MealPlanOption,
  MealPlanStatusEnum,
  PricePerBundle,
  ThumbnailImage,
} from "../types/meal.plan.types";

const ThumbnailImageSchema = new mongoose.Schema<ThumbnailImage>(
  {
    url: { type: String, required: true },
    originalName: String,
    mimeType: String,
    sizeInKb: Number,
  },
  { _id: false },
);

const PricePerBundleSchema = new mongoose.Schema<PricePerBundle>(
  {
    days: { type: Number, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

const MealPlanOptionSchema = new mongoose.Schema<MealPlanOption>(
  {
    label: { type: String, required: true },
    calories: { type: Number, required: true },
    mealsPerDay: { type: Number, required: true },
    pricesPerBundle: {
      type: [PricePerBundleSchema],
      default: [],
    },
  },
  { _id: false },
);

const MealPlanCategorySchema = new mongoose.Schema<
  IMealPlanCategoryDocument,
  IMealPlanCategoryModel
>(
  {
    mealPlanName: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: MealPlanStatusEnum,
      default: MealPlanStatusEnum.Active,
      required: true,
    },
    description: { type: String, default: "", required: true },
    thumbnailImages: {
      type: [ThumbnailImageSchema],
      default: [],
      required: true,
    },
    dayBundles: {
      type: [Number],
      default: [],
      required: true,
    },
    options: {
      type: [MealPlanOptionSchema],
      default: [],
      required: true,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

MealPlanCategorySchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const MealPlanCategoryModel = mongoose.model<
  IMealPlanCategoryDocument,
  IMealPlanCategoryModel
>("Meal Plan Category", MealPlanCategorySchema);

export default MealPlanCategoryModel;
