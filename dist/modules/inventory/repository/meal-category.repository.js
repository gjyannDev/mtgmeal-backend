"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const meals_category_model_1 = __importDefault(require("../../../modules/inventory/models/meals.category.model"));
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
class MealCategoryRepository extends BaseRepository_1.default {
    constructor(model = meals_category_model_1.default) {
        super(model);
        this.isMealCategoryExisting = async (filter) => {
            return this.findOne({ filter });
        };
        this.createMealCategory = async (data, session) => {
            return this.create(data, session);
        };
    }
}
exports.default = MealCategoryRepository;
