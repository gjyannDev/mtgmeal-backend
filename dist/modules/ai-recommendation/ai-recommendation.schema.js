"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRecommendationSchema = exports.saveHealthProfileSchema = exports.healthProfileSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const ai_recommendation_types_1 = require("./types/ai-recommendation.types");
exports.healthProfileSchema = zod_1.default.object({
    height: zod_1.default
        .number()
        .min(50, "Height must be at least 50cm")
        .max(300, "Height must be less than 300cm"),
    weight: zod_1.default
        .number()
        .min(20, "Weight must be at least 20kg")
        .max(500, "Weight must be less than 500kg"),
    age: zod_1.default
        .number()
        .min(13, "Age must be at least 13")
        .max(120, "Age must be less than 120"),
    gender: zod_1.default.nativeEnum(ai_recommendation_types_1.GenderEnum, {
        message: "Please select a valid gender",
    }),
    activityLevel: zod_1.default.nativeEnum(ai_recommendation_types_1.ActivityLevelEnum, {
        message: "Please select a valid activity level",
    }),
    fitnessGoal: zod_1.default.nativeEnum(ai_recommendation_types_1.FitnessGoalEnum, {
        message: "Please select a valid fitness goal",
    }),
    dietaryRestrictions: zod_1.default.string().max(500).optional(),
    allergyTags: zod_1.default.array(zod_1.default.string()).default([]),
    dietaryFlags: zod_1.default.array(zod_1.default.string()).default([]),
    exclusionNotes: zod_1.default.string().max(500).optional(),
});
exports.saveHealthProfileSchema = zod_1.default.object({
    healthProfile: exports.healthProfileSchema,
});
exports.generateRecommendationSchema = zod_1.default.object({
    healthProfile: exports.healthProfileSchema,
});
