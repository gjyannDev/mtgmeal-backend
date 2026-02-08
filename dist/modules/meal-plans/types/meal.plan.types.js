"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MenuSlots = exports.WeeklyMenuStatus = exports.MealPlanStatusEnum = void 0;
//Meal Plan Category Types
var MealPlanStatusEnum;
(function (MealPlanStatusEnum) {
    MealPlanStatusEnum["Active"] = "active";
    MealPlanStatusEnum["Inactive"] = "inactive";
})(MealPlanStatusEnum || (exports.MealPlanStatusEnum = MealPlanStatusEnum = {}));
// Weekly Menu Types
var WeeklyMenuStatus;
(function (WeeklyMenuStatus) {
    WeeklyMenuStatus["Published"] = "published";
    WeeklyMenuStatus["Draft"] = "draft";
})(WeeklyMenuStatus || (exports.WeeklyMenuStatus = WeeklyMenuStatus = {}));
var MenuSlots;
(function (MenuSlots) {
    MenuSlots["Breakfast"] = "breakfast";
    MenuSlots["Snack"] = "snack";
    MenuSlots["MealOne"] = "meal1";
    MenuSlots["MealTwo"] = "meal2";
    MenuSlots["MealThree"] = "meal3";
})(MenuSlots || (exports.MenuSlots = MenuSlots = {}));
