import ItemModel from "@/modules/inventory/models/items.model";
import MealModel from "@/modules/inventory/models/meals.model";
import WeeklyMenuModel from "@/modules/meal-plans/models/weekly.menu.model";

import { itemsSeed } from "./items.seed";
import { mealsSeed } from "./meals.seed";
import { weeklyMenusSeed } from "@/seeds/weekly.menu.seed";

export const seedMap = {
  items: {
    model: ItemModel,
    data: itemsSeed,
    uniqueKey: "sku",
  },
  meals: {
    model: MealModel,
    data: mealsSeed,
    uniqueKey: "mealName",
  },
  weeklyMenu: {
    model: WeeklyMenuModel,
    data: weeklyMenusSeed,
    uniqueKey: ["mealPlanId", "weekStart"], // ✅ FIX
  },
};
