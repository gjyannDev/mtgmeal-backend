import { MenuSlots } from "@/modules/meal-plans/types/meal.plan.types";

export const lifeStlyeSlotMap: Record<number, MenuSlots[]> = {
  3: [MenuSlots.Breakfast, MenuSlots.MealOne, MenuSlots.MealTwo],
  4: [
    MenuSlots.Breakfast,
    MenuSlots.Snack,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
  ],
  5: [
    MenuSlots.Breakfast,
    MenuSlots.Snack,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
  ],
  6: [
    MenuSlots.Breakfast,
    MenuSlots.Breakfast,
    MenuSlots.Snack,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
  ],
  7: [
    MenuSlots.Breakfast,
    MenuSlots.Breakfast,
    MenuSlots.Snack,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
    MenuSlots.MealThree,
  ],
} as const;

export const highProteinSlotMap: Record<number, MenuSlots[]> = {
  2: [MenuSlots.MealOne, MenuSlots.MealTwo],
  3: [MenuSlots.MealOne, MenuSlots.MealTwo, MenuSlots.MealThree],
  4: [
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
    MenuSlots.MealThree,
  ],
  5: [
    MenuSlots.Breakfast,
    MenuSlots.MealOne,
    MenuSlots.MealTwo,
    MenuSlots.MealThree,
    MenuSlots.MealThree,
  ],
};
