"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const meal_plan_category_model_1 = __importDefault(require("../models/meal-plan.category.model"));
class MealPlanRepository extends BaseRepository_1.default {
    constructor(model = meal_plan_category_model_1.default) {
        super(model);
        this.isMealPlanExisting = async (filter) => {
            return this.findOne({ filter });
        };
        this.createMealPlan = async (data, session) => {
            return this.create(data, session);
        };
        this.getAllMealPlanCategories = async ({ filter, options, }) => {
            return this.findAllDataInCollection({ filter, options });
        };
        this.getMealPlanCategoryById = async ({ id, options, }) => {
            return this.findById({ id, options });
        };
    }
}
exports.default = MealPlanRepository;
