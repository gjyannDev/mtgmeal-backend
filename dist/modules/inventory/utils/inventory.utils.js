"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAlertStockTitle = exports.generateStockAlertMessage = exports.unitMultiplier = exports.fromBaseUnit = exports.toBaseUnit = exports.ceilTo2Decimals = exports.buildSkuBase = void 0;
exports.slotToCategoryName = slotToCategoryName;
exports.normalizeUnit = normalizeUnit;
exports.getUnitCategory = getUnitCategory;
exports.convertQuantityStrict = convertQuantityStrict;
const meal_plan_types_1 = require("../../../modules/meal-plans/types/meal.plan.types");
const inventory_types_1 = require("../types/inventory.types");
const slotToCategoryNameMap = {
    [meal_plan_types_1.MenuSlots.Breakfast]: "Breakfast",
    [meal_plan_types_1.MenuSlots.Snack]: "Snack",
    [meal_plan_types_1.MenuSlots.MealOne]: "Meal One",
    [meal_plan_types_1.MenuSlots.MealTwo]: "Meal Two",
    [meal_plan_types_1.MenuSlots.MealThree]: "Meal Three",
};
function slotToCategoryName(slot) {
    return slotToCategoryNameMap[slot];
}
function normalizeUnit(unit) {
    const u = String(unit ?? "")
        .trim()
        .toLowerCase();
    switch (u) {
        case "kg":
            return inventory_types_1.UnitEnum.Kilogram;
        case "g":
            return inventory_types_1.UnitEnum.Gram;
        case "l":
            return inventory_types_1.UnitEnum.Liter;
        case "ml":
            return inventory_types_1.UnitEnum.Milliliter;
        case "pc":
            return inventory_types_1.UnitEnum.Piece;
        default:
            throw new Error(`Unsupported unit: ${unit}`);
    }
}
function getUnitCategory(unit) {
    if ([inventory_types_1.UnitEnum.Kilogram, inventory_types_1.UnitEnum.Gram].includes(unit))
        return "mass";
    if ([inventory_types_1.UnitEnum.Liter, inventory_types_1.UnitEnum.Milliliter].includes(unit))
        return "volume";
    if ([inventory_types_1.UnitEnum.Piece].includes(unit))
        return "count";
    throw new Error(`Unsupported unit category: ${unit}`);
}
function factorToBase(unit) {
    // base units: mass -> grams, volume -> milliliters, count -> pieces
    switch (unit) {
        // mass -> grams
        case inventory_types_1.UnitEnum.Kilogram:
            return 1000;
        case inventory_types_1.UnitEnum.Gram:
            return 1;
        // volume -> ml
        case inventory_types_1.UnitEnum.Liter:
            return 1000;
        case inventory_types_1.UnitEnum.Milliliter:
            return 1;
        // count -> pc
        case inventory_types_1.UnitEnum.Piece:
            return 1;
        default:
            throw new Error(`Missing factor for unit: ${unit}`);
    }
}
function convertQuantityStrict(quantity, fromUnit, toUnit) {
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
const buildSkuBase = (name) => {
    if (!name)
        return "ITEM";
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
exports.buildSkuBase = buildSkuBase;
const ceilTo2Decimals = (value) => {
    return Math.ceil((value + Number.EPSILON) * 100) / 100;
};
exports.ceilTo2Decimals = ceilTo2Decimals;
const toBaseUnit = (value, unit) => {
    switch (unit) {
        case inventory_types_1.UnitEnum.Kilogram:
            return Math.round(value * 1000); // grams
        case inventory_types_1.UnitEnum.Gram:
            return Math.round(value); // grams already base
        case inventory_types_1.UnitEnum.Liter:
            return Math.round(value * 1000); // milliliters
        case inventory_types_1.UnitEnum.Milliliter:
            return Math.round(value); // ml already base
        case inventory_types_1.UnitEnum.Piece:
            return Math.round(value); // pieces
        default:
            return Math.round(value);
    }
};
exports.toBaseUnit = toBaseUnit;
const fromBaseUnit = (value, unit) => {
    switch (unit) {
        case inventory_types_1.UnitEnum.Kilogram:
            return Number((value / 1000).toFixed(2)); // grams → kg
        case inventory_types_1.UnitEnum.Gram:
            return value; // already base
        case inventory_types_1.UnitEnum.Liter:
            return Number((value / 1000).toFixed(2)); // ml → L
        case inventory_types_1.UnitEnum.Milliliter:
            return value; // already base
        case inventory_types_1.UnitEnum.Piece:
            return value; // no decimals for pieces
        default:
            return value;
    }
};
exports.fromBaseUnit = fromBaseUnit;
const unitMultiplier = (unit) => {
    switch (unit) {
        case inventory_types_1.UnitEnum.Kilogram:
            return 1000; // grams
        case inventory_types_1.UnitEnum.Liter:
            return 1000; // ml
        case inventory_types_1.UnitEnum.Gram:
        case inventory_types_1.UnitEnum.Milliliter:
        case inventory_types_1.UnitEnum.Piece:
            return 1;
        default:
            return 1;
    }
};
exports.unitMultiplier = unitMultiplier;
const generateStockAlertMessage = (forecast) => {
    const { itemName, currentStock, twoWeekDemand, totalNeeded, shortage, recommendedOrder, unit, daysUntilStockout, ordersAffected, priority, } = forecast;
    // No upcoming demand — alert is triggered by reorder level only
    if (twoWeekDemand === 0 && currentStock > 0) {
        return (`${itemName} is below its reorder level (${currentStock} ${unit} remaining). ` +
            `No upcoming orders currently require this item, but consider restocking as a precaution.`);
    }
    if (priority === "critical") {
        if (currentStock <= 0) {
            return (`${itemName} is out of stock (0 ${unit}). ` +
                `${ordersAffected} upcoming order(s) need this item. ` +
                `Order at least ${recommendedOrder} ${unit} immediately!`);
        }
        return (`${itemName} has only ${currentStock} ${unit} remaining (≈${daysUntilStockout} day(s) left). ` +
            `${ordersAffected} upcoming order(s) need this item. Order ${recommendedOrder} ${unit} immediately!`);
    }
    else if (priority === "high") {
        return (`${itemName} stock (${currentStock} ${unit}) will not cover the next 2 weeks. ` +
            `Need: ${totalNeeded} ${unit} for ${ordersAffected} order(s). ` +
            `Shortage: ${Math.abs(shortage)} ${unit}. Recommend ordering ${recommendedOrder} ${unit}.`);
    }
    else if (priority === "medium") {
        return (`${itemName} stock is getting low. Current: ${currentStock} ${unit}, ` +
            `needed for 2 weeks: ${twoWeekDemand} ${unit} (${ordersAffected} order(s)). ` +
            `Consider ordering ${recommendedOrder} ${unit} to maintain safety buffer.`);
    }
    else {
        return `${itemName} stock is sufficient (${currentStock} ${unit}) for the next 2 weeks.`;
    }
};
exports.generateStockAlertMessage = generateStockAlertMessage;
const generateAlertStockTitle = (priority, itemName) => {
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
exports.generateAlertStockTitle = generateAlertStockTitle;
