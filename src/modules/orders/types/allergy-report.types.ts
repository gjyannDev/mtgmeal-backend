import { IOrderMeal } from "./orders.types";

// ============ Allergy Report Types ============

/**
 * A single conflicting ingredient within a meal that must be excluded.
 */
export interface AllergyConflictIngredient {
  ingredientName: string;
  matchedAllergens: string[];
}

/**
 * Conflict result for a single meal in a customer's order.
 */
export interface AllergyConflict {
  slot: string;
  mealName: string;
  mealAllergenTags: string[];
  matchedAllergens: string[];
}

/**
 * One customer row in the allergy exclusion report.
 */
export interface AllergyReportEntry {
  customerName: string;
  mealPlanName: string;
  deliveryWindow: string;
  deliveryArea: string;
  customerNotes: string;
  exclusionNotes: string;
  meals: AllergyReportMeal[];
}

/**
 * A meal within a single customer's report entry.
 */
export interface AllergyReportMeal {
  slot: string;
  mealName: string;
  allergenConflicts: string[];
}

/**
 * Query parameters for the allergy report endpoint.
 */
export interface AllergyReportParams {
  kitchenDate: string;
  deliveryArea?: string;
  deliveryWindow?: string;
}
