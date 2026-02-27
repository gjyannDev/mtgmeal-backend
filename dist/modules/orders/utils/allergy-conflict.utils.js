"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectAllergyConflicts = detectAllergyConflicts;
/**
 * Detects allergy conflicts between a customer's allergyTags
 * and the allergenTags on each meal in their order.
 *
 * Pure function — no DB calls. Operates on already-fetched data.
 *
 * @param customerAllergyTags - The customer's allergy tag list (e.g. ["nuts", "shellfish"])
 * @param orderMeals          - The order's meals array (with snapshot.allergenTags)
 * @returns Array of conflicts — empty if no conflicts found
 */
function detectAllergyConflicts(customerAllergyTags, orderMeals) {
    if (!customerAllergyTags.length || !orderMeals.length) {
        return [];
    }
    const customerSet = new Set(customerAllergyTags.map((t) => t.toLowerCase().trim()));
    const conflicts = [];
    for (const meal of orderMeals) {
        const mealTags = meal.snapshot.allergenTags ?? [];
        if (!mealTags.length)
            continue;
        const matched = mealTags.filter((tag) => customerSet.has(tag.toLowerCase().trim()));
        if (matched.length > 0) {
            conflicts.push({
                slot: meal.slot,
                mealName: meal.snapshot.mealName,
                mealAllergenTags: mealTags,
                matchedAllergens: matched,
            });
        }
    }
    return conflicts;
}
