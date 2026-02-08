"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickSlotsForMealsPerDayHighProteinPlan = exports.pickSlotsForMealsPerDayLifeStylePlan = void 0;
const meal_plan_constant_1 = require("../../../modules/meal-plans/constants/meal.plan.constant");
const pickSlotsForMealsPerDayLifeStylePlan = (allSlots, mealsPerDay) => {
    const target = meal_plan_constant_1.lifeStlyeSlotMap[Math.max(3, Math.min(mealsPerDay, 5))];
    const bySlot = new Map(allSlots.map((s) => [s.slot, s]));
    return target.map((s) => bySlot.get(s)).filter(Boolean);
};
exports.pickSlotsForMealsPerDayLifeStylePlan = pickSlotsForMealsPerDayLifeStylePlan;
const pickSlotsForMealsPerDayHighProteinPlan = (allSlots, mealsPerDay) => {
    const target = meal_plan_constant_1.highProteinSlotMap[Math.max(3, Math.min(mealsPerDay, 5))];
    const bySlot = new Map(allSlots.map((s) => [s.slot, s]));
    return target.map((s) => bySlot.get(s)).filter(Boolean);
};
exports.pickSlotsForMealsPerDayHighProteinPlan = pickSlotsForMealsPerDayHighProteinPlan;
