import {
  IMealPlanMealDocument,
  IMealPlanMealModel,
} from "@/modules/meal-plans/types/meal-plan.category.types";
import mongoose from "mongoose";

const MealPlanMealSchema = new mongoose.Schema<
  IMealPlanMealDocument,
  IMealPlanMealModel
>(
  {
    mealPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meal Plan Category",
      required: true,
    },
    mealId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meals",
      required: true,
    },
    nutritional: {
      calories: { type: Number, required: true },
      protein: { type: Number, required: true },
      carbs: { type: Number, required: true },
      fats: { type: Number, required: true },
    },
  },
  { timestamps: true }
);

MealPlanMealSchema.index(
  { mealPlanCategoryId: 1, mealId: 1 },
  { unique: true }
);

const MealPlanMealModel = mongoose.model<
  IMealPlanMealDocument,
  IMealPlanMealModel
>("Meal Plan Meal", MealPlanMealSchema);

export default MealPlanMealModel;
