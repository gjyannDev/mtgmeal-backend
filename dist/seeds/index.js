"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedMap = void 0;
const items_model_1 = __importDefault(require("../modules/inventory/models/items.model"));
const meals_model_1 = __importDefault(require("../modules/inventory/models/meals.model"));
const weekly_menu_model_1 = __importDefault(require("../modules/meal-plans/models/weekly.menu.model"));
const items_seed_1 = require("./items.seed");
const meals_seed_1 = require("./meals.seed");
const weekly_menu_seed_1 = require("../seeds/weekly.menu.seed");
exports.seedMap = {
    items: {
        model: items_model_1.default,
        data: items_seed_1.itemsSeed,
        uniqueKey: "sku",
    },
    meals: {
        model: meals_model_1.default,
        data: meals_seed_1.mealsSeed,
        uniqueKey: "mealName",
    },
    weeklyMenu: {
        model: weekly_menu_model_1.default,
        data: weekly_menu_seed_1.weeklyMenusSeed,
        uniqueKey: ["mealPlanId", "weekStart"], // ✅ FIX
    },
};
