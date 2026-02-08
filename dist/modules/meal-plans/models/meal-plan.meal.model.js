"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const MealPlanMealSchema = new mongoose_1.default.Schema({
    mealPlanId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meal Plan Category",
        required: true,
    },
    mealId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meals",
        required: true,
    },
    nutritional: {
        calories: { type: Number, required: true },
        protein: { type: Number, required: true },
        carbs: { type: Number, required: true },
        fats: { type: Number, required: true },
    },
}, { timestamps: true });
MealPlanMealSchema.index({ mealPlanCategoryId: 1 }, { unique: true });
const MealPlanMealModel = mongoose_1.default.model("Meal Plan Meal", MealPlanMealSchema);
exports.default = MealPlanMealModel;
