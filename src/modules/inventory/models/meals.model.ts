import mongoose, { Query, Schema } from "mongoose";
import {
  IMealIngredient,
  IMealsDocument,
  IMealsModel,
} from "../types/inventory.types";

const IngredientEntrySchema = new mongoose.Schema<IMealIngredient>({
  ingredientId: { type: Schema.Types.ObjectId, ref: "Item", required: true },
  ingredientName: String,
  quantity: { type: Number, required: true },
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
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

IngredientEntrySchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const MealModel = mongoose.model<IMealsDocument, IMealsModel>(
  "Meals",
  MealSchema
);

export default MealModel;
