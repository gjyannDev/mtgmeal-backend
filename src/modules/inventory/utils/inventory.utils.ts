import { MenuSlots } from "@/modules/meal-plans/types/meal.plan.types";
import { UnitEnum } from "../types/inventory.types";

const slotToCategoryNameMap: Record<string, string> = {
  [MenuSlots.Breakfast]: "Breakfast",
  [MenuSlots.Snack]: "Snack",
  [MenuSlots.MealOne]: "Meal One",
  [MenuSlots.MealTwo]: "Meal Two",
  [MenuSlots.MealThree]: "Meal Three",
};

export function slotToCategoryName(slot: string): string | undefined {
  return slotToCategoryNameMap[slot];
}

type UnitCategory = "mass" | "volume" | "count";

export function normalizeUnit(unit: string): UnitEnum {
  const u = String(unit ?? "")
    .trim()
    .toLowerCase();

  switch (u) {
    case "kg":
      return UnitEnum.Kilogram;
    case "g":
      return UnitEnum.Gram;
    case "l":
      return UnitEnum.Liter;
    case "ml":
      return UnitEnum.Milliliter;
    case "pc":
      return UnitEnum.Piece;

    default:
      throw new Error(`Unsupported unit: ${unit}`);
  }
}

export function getUnitCategory(unit: UnitEnum): UnitCategory {
  if ([UnitEnum.Kilogram, UnitEnum.Gram].includes(unit)) return "mass";

  if ([UnitEnum.Liter, UnitEnum.Milliliter].includes(unit)) return "volume";

  if ([UnitEnum.Piece].includes(unit)) return "count";

  throw new Error(`Unsupported unit category: ${unit}`);
}

function factorToBase(unit: UnitEnum): number {
  // base units: mass -> grams, volume -> milliliters, count -> pieces
  switch (unit) {
    // mass -> grams
    case UnitEnum.Kilogram:
      return 1000;
    case UnitEnum.Gram:
      return 1;

    // volume -> ml
    case UnitEnum.Liter:
      return 1000;
    case UnitEnum.Milliliter:
      return 1;

    // count -> pc
    case UnitEnum.Piece:
      return 1;

    default:
      throw new Error(`Missing factor for unit: ${unit}`);
  }
}

export function convertQuantityStrict(
  quantity: number,
  fromUnit: UnitEnum,
  toUnit: UnitEnum,
): number {
  if (!Number.isFinite(quantity))
    throw new Error(`Invalid quantity: ${quantity}`);

  const fromCat = getUnitCategory(fromUnit);
  const toCat = getUnitCategory(toUnit);

  // This is the "pc is not the same" enforcement:
  if (fromCat !== toCat) {
    throw new Error(`Incompatible units: ${fromUnit} -> ${toUnit}`);
  }

  const base = quantity * factorToBase(fromUnit);

  return base / factorToBase(toUnit);
}

// Helper to build SKU base from item name
export const buildSkuBase = (name?: string) => {
  if (!name) return "ITEM";

  const words = name.split(/\s+/).filter(Boolean);

  if (words.length > 1) {
    return words
      .map((w) => w[0])
      .join("")
      .slice(0, 3)
      .toUpperCase();
  }

  return name.slice(0, 3).toUpperCase();
};

export const ceilTo2Decimals = (value: number): number => {
  return Math.ceil((value + Number.EPSILON) * 100) / 100;
};

export const toBaseUnit = (value: number, unit: string): number => {
  switch (unit) {
    case UnitEnum.Kilogram:
      return Math.round(value * 1000); // grams
    case UnitEnum.Gram:
      return Math.round(value); // grams already base
    case UnitEnum.Liter:
      return Math.round(value * 1000); // milliliters
    case UnitEnum.Milliliter:
      return Math.round(value); // ml already base
    case UnitEnum.Piece:
      return Math.round(value); // pieces
    default:
      return Math.round(value);
  }
};

export const fromBaseUnit = (value: number, unit: string): number => {
  switch (unit) {
    case UnitEnum.Kilogram:
      return Number((value / 1000).toFixed(2)); // grams → kg
    case UnitEnum.Gram:
      return value; // already base
    case UnitEnum.Liter:
      return Number((value / 1000).toFixed(2)); // ml → L
    case UnitEnum.Milliliter:
      return value; // already base
    case UnitEnum.Piece:
      return value; // no decimals for pieces
    default:
      return value;
  }
};

export const unitMultiplier = (unit: string) => {
  switch (unit) {
    case UnitEnum.Kilogram:
      return 1000; // grams
    case UnitEnum.Liter:
      return 1000; // ml
    case UnitEnum.Gram:
    case UnitEnum.Milliliter:
    case UnitEnum.Piece:
      return 1;
    default:
      return 1;
  }
};

export const generateStockAlertMessage = (forecast: any): string => {
  const {
    itemName,
    currentStock,
    twoWeekDemand,
    totalNeeded,
    shortage,
    recommendedOrder,
    unit,
    daysUntilStockout,
    ordersAffected,
    priority,
  } = forecast;

  // No upcoming demand — alert is triggered by reorder level only
  if (twoWeekDemand === 0 && currentStock > 0) {
    return (
      `${itemName} is below its reorder level (${currentStock} ${unit} remaining). ` +
      `No upcoming orders currently require this item, but consider restocking as a precaution.`
    );
  }

  if (priority === "critical") {
    if (currentStock <= 0) {
      return (
        `${itemName} is out of stock (0 ${unit}). ` +
        `${ordersAffected} upcoming order(s) need this item. ` +
        `Order at least ${recommendedOrder} ${unit} immediately!`
      );
    }
    return (
      `${itemName} has only ${currentStock} ${unit} remaining (≈${daysUntilStockout} day(s) left). ` +
      `${ordersAffected} upcoming order(s) need this item. Order ${recommendedOrder} ${unit} immediately!`
    );
  } else if (priority === "high") {
    return (
      `${itemName} stock (${currentStock} ${unit}) will not cover the next 2 weeks. ` +
      `Need: ${totalNeeded} ${unit} for ${ordersAffected} order(s). ` +
      `Shortage: ${Math.abs(shortage)} ${unit}. Recommend ordering ${recommendedOrder} ${unit}.`
    );
  } else if (priority === "medium") {
    return (
      `${itemName} stock is getting low. Current: ${currentStock} ${unit}, ` +
      `needed for 2 weeks: ${twoWeekDemand} ${unit} (${ordersAffected} order(s)). ` +
      `Consider ordering ${recommendedOrder} ${unit} to maintain safety buffer.`
    );
  } else {
    return `${itemName} stock is sufficient (${currentStock} ${unit}) for the next 2 weeks.`;
  }
};

export const generateAlertStockTitle = (
  priority: string,
  itemName: string,
): string => {
  switch (priority) {
    case "critical":
      return `Critical Stock Alert: ${itemName}`;
    case "high":
      return `High Stock Alert: ${itemName}`;
    case "medium":
      return `Medium Stock Alert: ${itemName}`;
    case "low":
      return `Low Stock Alert: ${itemName}`;
    default:
      return `Stock Alert: ${itemName}`;
  }
};
