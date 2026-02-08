"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const meal_plan_meal_model_1 = __importDefault(require("../../../modules/meal-plans/models/meal-plan.meal.model"));
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
class MealPlanMealRespository extends BaseRepository_1.default {
    constructor(model = meal_plan_meal_model_1.default) {
        super(model);
    }
    async upsertByPlanAndMeal({ filter, update, session, }) {
        return this.findOrCreate({ filter, update, session });
    }
}
exports.default = MealPlanMealRespository;
