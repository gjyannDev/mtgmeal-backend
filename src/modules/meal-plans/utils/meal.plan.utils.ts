import {
  highProteinSlotMap,
  lifeStlyeSlotMap,
} from "@/modules/meal-plans/constants/meal.plan.constant";
import {
  MenuSlots,
  TargetSlotTypes,
} from "@/modules/meal-plans/types/meal.plan.types";

export const pickSlotsForMealsPerDayLifeStylePlan = (
  allSlots: { slot: MenuSlots; mealId: any }[],
  mealsPerDay: number
) => {
  const target = lifeStlyeSlotMap[Math.max(3, Math.min(mealsPerDay, 5))];
  const bySlot = new Map(allSlots.map((s) => [s.slot, s]));
  return target.map((s) => bySlot.get(s)).filter(Boolean) as TargetSlotTypes[];
};

export const pickSlotsForMealsPerDayHighProteinPlan = (
  allSlots: { slot: MenuSlots; mealId: any }[],
  mealsPerDay: number
) => {
  const target = highProteinSlotMap[Math.max(3, Math.min(mealsPerDay, 5))];
  const bySlot = new Map(allSlots.map((s) => [s.slot, s]));
  return target.map((s) => bySlot.get(s)).filter(Boolean) as TargetSlotTypes[];
};
