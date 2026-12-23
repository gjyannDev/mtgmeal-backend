import { GEMINI_API_KEY, GEMINI_MODEL } from "../../../config/env";
import { GoogleGenAI } from "@google/genai";
import {
  NOT_FOUND,
  INTERNAL_SERVER_ERROR,
} from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import MealPlanCategoryModel from "../../meal-plans/models/meal-plan.category.model";
import { MealPlanStatusEnum } from "../../meal-plans/types/meal.plan.types";
import UserModel from "../../user/models/user.model";
import UserRepository from "../../user/repository/user.repository";
import { IUserDocument } from "../../user/types/user.types";
import UserRecommendationRepository from "../repository/user-recommendation.repository";
import {
  GenerateRecommendationParams,
  IHealthProfile,
  IUserRecommendationDocument,
  RecommendationResult,
  SaveHealthProfileParams,
} from "../types/ai-recommendation.types";
import mongoose from "mongoose";

export default class AIRecommendationService {
  private readonly userBaseService = new BaseService<IUserDocument>(
    new UserRepository(),
  );
  private readonly genAI: GoogleGenAI;

  constructor(
    private readonly userRepository = new UserRepository(),
    private readonly userRecommendationRepository = new UserRecommendationRepository(),
  ) {
    this.genAI = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
    });
  }

  async saveHealthProfile({ userId, healthProfile }: SaveHealthProfileParams) {
    const user = await this.userRepository.findById({ id: userId });
    appAssert(user, NOT_FOUND, "User not found");

    const updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          healthProfile,
          onboardingCompleted: true,
        },
      },
      { new: true },
    );

    return updatedUser?.omitPassword();
  }

  async generateRecommendation({
    userId,
    healthProfile,
  }: GenerateRecommendationParams): Promise<RecommendationResult> {
    // Get all active meal plan categories
    const mealPlanCategories = await MealPlanCategoryModel.find({
      status: MealPlanStatusEnum.Active,
    });

    appAssert(
      mealPlanCategories.length > 0,
      NOT_FOUND,
      "No active meal plans available",
    );

    // Build meal plan context for the AI
    const mealPlanContext = mealPlanCategories.map((plan) => ({
      id: plan._id.toString(),
      name: plan.mealPlanName,
      description: plan.description,
      options: plan.options.map((opt) => ({
        label: opt.label,
        calories: opt.calories,
        mealsPerDay: opt.mealsPerDay,
      })),
    }));

    // Generate recommendation using Gemini
    const recommendation = await this.callGeminiAPI(
      healthProfile,
      mealPlanContext,
    );

    // Save recommendation to history
    await this.userRecommendationRepository.create({
      userId,
      recommendedMealPlanId: new mongoose.Types.ObjectId(
        recommendation.recommendedMealPlanId,
      ),
      recommendedMealPlanName: recommendation.recommendedMealPlanName,
      explanation: recommendation.explanation,
      healthProfileSnapshot: healthProfile,
    } as Partial<IUserRecommendationDocument>);

    return recommendation;
  }

  private async callGeminiAPI(
    healthProfile: IHealthProfile,
    mealPlanContext: Array<{
      id: string;
      name: string;
      description?: string;
      options: Array<{
        label: string;
        calories: number;
        mealsPerDay: number;
      }>;
    }>,
  ): Promise<RecommendationResult> {
    const prompt = this.buildPrompt(healthProfile, mealPlanContext);

    try {
      // Request with JSON mode enabled
      const response = await this.genAI.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          maxOutputTokens: 2048, // includes the model's thinking tokens
          responseMimeType: "application/json", // Force JSON output
        },
      });

      const text = response?.text;

      appAssert(text, NOT_FOUND, "Empty response from AI");

      // Log the raw response for debugging
      console.log("Raw Gemini Response:", text);

      // Try to extract JSON from different formats
      let jsonMatch = text?.match(/```(?:json)?\s*([\s\S]*?)```/i); // JSON in code fence
      if (!jsonMatch) {
        jsonMatch = text?.match(/\{[\s\S]*\}/); // Plain JSON
      }

      appAssert(
        jsonMatch,
        INTERNAL_SERVER_ERROR,
        `Failed to parse AI response. Raw text: ${text?.substring(0, 200)}...`,
      );

      // Parse the extracted JSON (use [1] for code fence match, [0] for plain)
      const jsonString = jsonMatch[1] || jsonMatch[0];
      const parsed = JSON.parse(jsonString);

      // Validate that the recommended plan exists
      const validPlan = mealPlanContext.find(
        (plan) => plan.id === parsed.recommendedMealPlanId,
      );

      const availablePlanIds = mealPlanContext.map((p) => p.id).join(", ");
      appAssert(
        validPlan,
        INTERNAL_SERVER_ERROR,
        `AI recommended an invalid meal plan: ${parsed.recommendedMealPlanId}. Available plans: ${availablePlanIds}`,
      );

      return {
        recommendedMealPlanId: parsed.recommendedMealPlanId,
        recommendedMealPlanName: validPlan.name,
        explanation: parsed.explanation,
      };
    } catch (error: any) {
      console.error("Gemini API Error:", error?.message || error);

      // Fallback: Return the first meal plan if AI fails
      const fallbackPlan = mealPlanContext[0];
      return {
        recommendedMealPlanId: fallbackPlan.id,
        recommendedMealPlanName: fallbackPlan.name,
        explanation:
          "Based on your profile, we recommend starting with our " +
          fallbackPlan.name +
          " plan. This plan offers a balanced approach to nutrition that can be adjusted based on your progress.",
      };
    }
  }

  private buildPrompt(
    healthProfile: IHealthProfile,
    mealPlanContext: Array<{
      id: string;
      name: string;
      description?: string;
      options: Array<{
        label: string;
        calories: number;
        mealsPerDay: number;
      }>;
    }>,
  ): string {
    const activityLevelDescriptions: Record<string, string> = {
      sedentary: "little or no exercise",
      lightly_active: "light exercise 1-3 days/week",
      moderately_active: "moderate exercise 3-5 days/week",
      very_active: "hard exercise 6-7 days/week",
      extra_active: "very hard exercise & physical job",
    };

    const fitnessGoalDescriptions: Record<string, string> = {
      weight_loss: "lose weight and reduce body fat",
      muscle_gain: "build muscle and increase strength",
      maintenance: "maintain current weight and fitness",
      improve_health: "improve overall health and wellness",
      increase_energy: "increase daily energy levels",
    };

    return `You are a professional nutritionist and fitness expert. Based on the user's health profile, recommend the most suitable meal plan from the available options.

    USER HEALTH PROFILE:
    - Height: ${healthProfile.height} cm
    - Weight: ${healthProfile.weight} kg
    - Age: ${healthProfile.age} years
    - Gender: ${healthProfile.gender}
    - Activity Level: ${activityLevelDescriptions[healthProfile.activityLevel] || healthProfile.activityLevel}
    - Fitness Goal: ${fitnessGoalDescriptions[healthProfile.fitnessGoal] || healthProfile.fitnessGoal}
    - Dietary Restrictions: ${healthProfile.dietaryRestrictions || "None specified"}

    AVAILABLE MEAL PLANS:
    ${mealPlanContext
      .map(
        (plan) => `
          Plan ID: ${plan.id}
          Plan Name: ${plan.name}
          Description: ${plan.description || "No description"}
          Options: ${plan.options.map((opt) => `${opt.label} (${opt.calories} cal, ${opt.mealsPerDay} meals/day)`).join(", ")}
          `,
      )
      .join("\n")}

    Based on the user's profile and goals, analyze which meal plan would be most beneficial and provide a personalized recommendation.

    IMPORTANT: Respond ONLY with a valid JSON object in this exact format:
    {
      "recommendedMealPlanId": "<the id of the recommended plan>",
      "explanation": "<a friendly, personalized 2-3 sentence explanation of why this plan is recommended for the user, mentioning their specific goals and how the plan helps achieve them>"
    }`;
  }

  async getHealthProfile(userId: mongoose.Types.ObjectId) {
    const user = await this.userRepository.findById({ id: userId });
    appAssert(user, NOT_FOUND, "User not found");
    return user.healthProfile ?? null;
  }

  async getRecommendationHistory(userId: mongoose.Types.ObjectId) {
    return this.userRecommendationRepository.findAllDataInCollection({
      filter: { userId },
      options: { sort: { createdAt: -1 }, populate: "recommendedMealPlanId" },
    });
  }

  async getLatestRecommendation(userId: mongoose.Types.ObjectId) {
    return this.userRecommendationRepository.findOne({
      filter: { userId },
      options: { sort: { createdAt: -1 }, populate: "recommendedMealPlanId" },
    });
  }
}
