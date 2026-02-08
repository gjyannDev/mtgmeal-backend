"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const meals_model_1 = __importDefault(require("../models/meals.model"));
class MealRepository extends BaseRepository_1.default {
    constructor(model = meals_model_1.default) {
        super(model);
        this.isMealExisting = async (filter) => {
            return this.findOne({ filter });
        };
        this.createMeal = async (data, session) => {
            return this.create(data, session);
        };
    }
}
exports.default = MealRepository;
