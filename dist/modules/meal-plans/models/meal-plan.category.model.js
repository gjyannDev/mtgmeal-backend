"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const meal_plan_types_1 = require("../types/meal.plan.types");
const ThumbnailImageSchema = new mongoose_1.default.Schema({
    url: { type: String, required: true },
    originalName: String,
    mimeType: String,
    sizeInKb: Number,
}, { _id: false });
const PricePerBundleSchema = new mongoose_1.default.Schema({
    days: { type: Number, required: true },
    price: { type: Number, required: true },
}, { _id: false });
const MealPlanOptionSchema = new mongoose_1.default.Schema({
    label: { type: String, required: true },
    calories: { type: Number, required: true },
    mealsPerDay: { type: Number, required: true },
    pricesPerBundle: {
        type: [PricePerBundleSchema],
        default: [],
    },
}, { _id: false });
const MealPlanCategorySchema = new mongoose_1.default.Schema({
    mealPlanName: { type: String, required: true, trim: true },
    status: {
        type: String,
        enum: meal_plan_types_1.MealPlanStatusEnum,
        default: meal_plan_types_1.MealPlanStatusEnum.Active,
        required: true,
    },
    description: { type: String, default: "", required: true },
    thumbnailImages: {
        type: [ThumbnailImageSchema],
        default: [],
        required: true,
    },
    dayBundles: {
        type: [Number],
        default: [],
        required: true,
    },
    options: {
        type: [MealPlanOptionSchema],
        default: [],
        required: true,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
}, { timestamps: true });
MealPlanCategorySchema.pre(/^find/, function (next) {
    this.where({ isDeleted: false });
    next();
});
const MealPlanCategoryModel = mongoose_1.default.model("Meal Plan Category", MealPlanCategorySchema);
exports.default = MealPlanCategoryModel;
