import z from "zod";
import {
  ActivityLevelEnum,
  FitnessGoalEnum,
  GenderEnum,
} from "./types/ai-recommendation.types";

export const healthProfileSchema = z.object({
  height: z
    .number()
    .min(50, "Height must be at least 50cm")
    .max(300, "Height must be less than 300cm"),
  weight: z
    .number()
    .min(20, "Weight must be at least 20kg")
    .max(500, "Weight must be less than 500kg"),
  age: z
    .number()
    .min(13, "Age must be at least 13")
    .max(120, "Age must be less than 120"),
  gender: z.nativeEnum(GenderEnum, {
    message: "Please select a valid gender",
  }),
  activityLevel: z.nativeEnum(ActivityLevelEnum, {
    message: "Please select a valid activity level",
  }),
  fitnessGoal: z.nativeEnum(FitnessGoalEnum, {
    message: "Please select a valid fitness goal",
  }),
  dietaryRestrictions: z.string().max(500).optional(),
  allergyTags: z.array(z.string()).default([]),
  dietaryFlags: z.array(z.string()).default([]),
  exclusionNotes: z.string().max(500).optional(),
});

export const saveHealthProfileSchema = z.object({
  healthProfile: healthProfileSchema,
});

export const generateRecommendationSchema = z.object({
  healthProfile: healthProfileSchema,
});

export type HealthProfileFormValues = z.infer<typeof healthProfileSchema>;
export type SaveHealthProfileDto = z.infer<typeof saveHealthProfileSchema>;
export type GenerateRecommendationDto = z.infer<
  typeof generateRecommendationSchema
>;
