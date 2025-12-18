import {
  IMealCategoryDocument,
  IMealCategoryModel,
} from "@/modules/inventory/types/inventory.types";
import mongoose, { Query, Schema } from "mongoose";

const MealCategorySchema = new Schema<
  IMealCategoryDocument,
  IMealCategoryModel
>(
  {
    name: { type: String, required: true, unique: true },
    description: String,
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

MealCategorySchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const MealCategoryModel = mongoose.model<
  IMealCategoryDocument,
  IMealCategoryModel
>("MealCategory", MealCategorySchema);
export default MealCategoryModel;
