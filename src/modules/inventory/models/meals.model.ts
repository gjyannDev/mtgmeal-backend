import mongoose, { Query, Schema } from "mongoose";
import {
  IMealIngredient,
  IMealsDocument,
  IMealsModel,
} from "../types/inventory.types";

const IngredientEntrySchema = new mongoose.Schema<IMealIngredient>({
  ingredientId: { type: Schema.Types.ObjectId, ref: "Item", required: true },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true },
});

const MealSchema = new mongoose.Schema<IMealsDocument, IMealsModel>(
  {
    mealCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "MealCategory",
      required: true,
    },
    mealName: { type: String, required: true },
    ingredientEntry: [IngredientEntrySchema],
    allergenTags: { type: [String], default: [] },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

MealSchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const MealModel = mongoose.model<IMealsDocument, IMealsModel>(
  "Meals",
  MealSchema,
);

export default MealModel;
