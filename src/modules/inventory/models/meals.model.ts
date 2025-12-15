import mongoose, { Schema } from "mongoose";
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
    mealName: { type: String, required: true },
    mealCategory: { type: String, required: true },
    nutritional: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbs: { type: Number, default: 0 },
      fats: { type: Number, default: 0 },
    },
    ingredientEntry: [IngredientEntrySchema],
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const MealModel = mongoose.model<IMealsDocument, IMealsModel>(
  "Meals",
  MealSchema
);

export default MealModel;
