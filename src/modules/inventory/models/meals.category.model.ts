import {
  IMealCategoryDocument,
  IMealCategoryModel,
} from "@/modules/inventory/types/inventory.types";
import mongoose, { Schema } from "mongoose";

const MealCategorySchema = new Schema<
  IMealCategoryDocument,
  IMealCategoryModel
>(
  {
    name: { type: String, required: true, unique: true },
    description: String,
  },
  { timestamps: true }
);

const MealCategoryModel = mongoose.model<
  IMealCategoryDocument,
  IMealCategoryModel
>("MealCategory", MealCategorySchema);
export default MealCategoryModel;
