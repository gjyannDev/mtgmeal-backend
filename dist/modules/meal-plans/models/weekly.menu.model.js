"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const meal_plan_types_1 = require("../../../modules/meal-plans/types/meal.plan.types");
const mongoose_1 = __importDefault(require("mongoose"));
const WeeklyMenuSlotSchema = new mongoose_1.default.Schema({
    slot: {
        type: String,
        enum: Object.values(meal_plan_types_1.MenuSlots),
        required: true,
    },
    mealId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meals",
        required: true,
    },
}, { _id: false });
const WeeklyMenuDaySchema = new mongoose_1.default.Schema({
    date: { type: String, required: true },
    slots: { type: [WeeklyMenuSlotSchema], default: [] },
}, { _id: false });
const WeeklyMenuSchema = new mongoose_1.default.Schema({
    mealPlanId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Meal Plan Category",
        required: true,
    },
    weekStart: { type: String, required: true },
    weekEnd: { type: String, required: true },
    status: {
        type: String,
        enum: Object.values(meal_plan_types_1.WeeklyMenuStatus),
        default: meal_plan_types_1.WeeklyMenuStatus.Draft,
        required: true,
    },
    days: { type: [WeeklyMenuDaySchema], default: [], required: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
}, { timestamps: true });
WeeklyMenuSchema.index({ mealPlanId: 1, weekStart: 1 }, { unique: true });
WeeklyMenuSchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});
const WeeklyMenuModel = mongoose_1.default.model("Weekly Menu", WeeklyMenuSchema);
exports.default = WeeklyMenuModel;
