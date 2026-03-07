"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("../../../config/env");
const genai_1 = require("@google/genai");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const meal_plan_category_model_1 = __importDefault(require("../../meal-plans/models/meal-plan.category.model"));
const meal_plan_types_1 = require("../../meal-plans/types/meal.plan.types");
const user_model_1 = __importDefault(require("../../user/models/user.model"));
const user_repository_1 = __importDefault(require("../../user/repository/user.repository"));
const user_recommendation_repository_1 = __importDefault(require("../repository/user-recommendation.repository"));
const mongoose_1 = __importDefault(require("mongoose"));
class AIRecommendationService {
    constructor(userRepository = new user_repository_1.default(), userRecommendationRepository = new user_recommendation_repository_1.default()) {
        this.userRepository = userRepository;
        this.userRecommendationRepository = userRecommendationRepository;
        this.userBaseService = new BaseService_1.default(new user_repository_1.default());
        this.genAI = new genai_1.GoogleGenAI({
            apiKey: env_1.GEMINI_API_KEY,
        });
    }
    async saveHealthProfile({ userId, healthProfile }) {
        const user = await this.userRepository.findById({ id: userId });
        (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
        const updatedUser = await user_model_1.default.findByIdAndUpdate(userId, {
            $set: {
                healthProfile,
                onboardingCompleted: true,
            },
        }, { new: true });
        return updatedUser?.omitPassword();
    }
    async generateRecommendation({ userId, healthProfile, }) {
        // Get all active meal plan categories
        const mealPlanCategories = await meal_plan_category_model_1.default.find({
            status: meal_plan_types_1.MealPlanStatusEnum.Active,
        });
        (0, appAssert_utils_1.default)(mealPlanCategories.length > 0, httpStatusCode_1.NOT_FOUND, "No active meal plans available");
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
        const recommendation = await this.callGeminiAPI(healthProfile, mealPlanContext);
        // Save recommendation to history
        await this.userRecommendationRepository.create({
            userId,
            recommendedMealPlanId: new mongoose_1.default.Types.ObjectId(recommendation.recommendedMealPlanId),
            recommendedMealPlanName: recommendation.recommendedMealPlanName,
            explanation: recommendation.explanation,
            healthProfileSnapshot: healthProfile,
        });
        return recommendation;
    }
    async callGeminiAPI(healthProfile, mealPlanContext) {
        const prompt = this.buildPrompt(healthProfile, mealPlanContext);
        try {
            // Request with JSON mode enabled
            const response = await this.genAI.models.generateContent({
                model: "gemini-2.5-flash-lite",
                contents: prompt,
                config: {
                    temperature: 0.7,
                    maxOutputTokens: 512,
                    responseMimeType: "application/json", // Force JSON output
                },
            });
            const text = response?.text;
            (0, appAssert_utils_1.default)(text, httpStatusCode_1.NOT_FOUND, "Empty response from AI");
            // Log the raw response for debugging
            console.log("Raw Gemini Response:", text);
            // Try to extract JSON from different formats
            let jsonMatch = text?.match(/```(?:json)?\s*([\s\S]*?)```/i); // JSON in code fence
            if (!jsonMatch) {
                jsonMatch = text?.match(/\{[\s\S]*\}/); // Plain JSON
            }
            (0, appAssert_utils_1.default)(jsonMatch, httpStatusCode_1.INTERNAL_SERVER_ERROR, `Failed to parse AI response. Raw text: ${text?.substring(0, 200)}...`);
            // Parse the extracted JSON (use [1] for code fence match, [0] for plain)
            const jsonString = jsonMatch[1] || jsonMatch[0];
            const parsed = JSON.parse(jsonString);
            // Validate that the recommended plan exists
            const validPlan = mealPlanContext.find((plan) => plan.id === parsed.recommendedMealPlanId);
            const availablePlanIds = mealPlanContext.map((p) => p.id).join(", ");
            (0, appAssert_utils_1.default)(validPlan, httpStatusCode_1.INTERNAL_SERVER_ERROR, `AI recommended an invalid meal plan: ${parsed.recommendedMealPlanId}. Available plans: ${availablePlanIds}`);
            return {
                recommendedMealPlanId: parsed.recommendedMealPlanId,
                recommendedMealPlanName: validPlan.name,
                explanation: parsed.explanation,
            };
        }
        catch (error) {
            console.error("Gemini API Error:", error?.message || error);
            // Fallback: Return the first meal plan if AI fails
            const fallbackPlan = mealPlanContext[0];
            return {
                recommendedMealPlanId: fallbackPlan.id,
                recommendedMealPlanName: fallbackPlan.name,
                explanation: "Based on your profile, we recommend starting with our " +
                    fallbackPlan.name +
                    " plan. This plan offers a balanced approach to nutrition that can be adjusted based on your progress.",
            };
        }
    }
    buildPrompt(healthProfile, mealPlanContext) {
        const activityLevelDescriptions = {
            sedentary: "little or no exercise",
            lightly_active: "light exercise 1-3 days/week",
            moderately_active: "moderate exercise 3-5 days/week",
            very_active: "hard exercise 6-7 days/week",
            extra_active: "very hard exercise & physical job",
        };
        const fitnessGoalDescriptions = {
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
            .map((plan) => `
          Plan ID: ${plan.id}
          Plan Name: ${plan.name}
          Description: ${plan.description || "No description"}
          Options: ${plan.options.map((opt) => `${opt.label} (${opt.calories} cal, ${opt.mealsPerDay} meals/day)`).join(", ")}
          `)
            .join("\n")}

    Based on the user's profile and goals, analyze which meal plan would be most beneficial and provide a personalized recommendation.

    IMPORTANT: Respond ONLY with a valid JSON object in this exact format:
    {
      "recommendedMealPlanId": "<the id of the recommended plan>",
      "explanation": "<a friendly, personalized 2-3 sentence explanation of why this plan is recommended for the user, mentioning their specific goals and how the plan helps achieve them>"
    }`;
    }
    async getHealthProfile(userId) {
        const user = await this.userRepository.findById({ id: userId });
        (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
        return user.healthProfile ?? null;
    }
    async getRecommendationHistory(userId) {
        return this.userRecommendationRepository.findAllDataInCollection({
            filter: { userId },
            options: { sort: { createdAt: -1 }, populate: "recommendedMealPlanId" },
        });
    }
    async getLatestRecommendation(userId) {
        return this.userRecommendationRepository.findOne({
            filter: { userId },
            options: { sort: { createdAt: -1 }, populate: "recommendedMealPlanId" },
        });
    }
}
exports.default = AIRecommendationService;
