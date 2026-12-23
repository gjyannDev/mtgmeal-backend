import {
  FindAllDataInCollectionParams,
  FindByIdAndUpdateParams,
  FindByIdParams,
} from "@/shared/types/db-types";
import { SortOrder } from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  CONFLICT,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
} from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import {
  MealPlanCategoryType,
  WeeklyMenuValueTypes,
} from "../meal.plan.schema";
import {
  ChatbotMessage,
  ChatbotQuestionParams,
  ChatbotResponse,
  IMealPlanCategoryDocument,
  IWeeklyMenuDocument,
  MealPlanStatusEnum,
  UpdateDaySlotsParams,
  WeeklyMenuStatus,
} from "../types/meal.plan.types";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import { DateTime } from "luxon";
import agenda from "@/queues/agenda.client";
import MealPlanCategoryModel from "@/modules/meal-plans/models/meal-plan.category.model";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_API_KEY, GEMINI_MODEL } from "../../../config/env";

export default class MealPlanService {
  private readonly mealPlanCategoryCrud: BaseService<IMealPlanCategoryDocument>;
  private readonly weeklyMenuCrud: BaseService<IWeeklyMenuDocument>;
  private readonly genAI: GoogleGenAI;

  constructor(
    private readonly mealPlanRepository: MealPlanRepository,
    private readonly weeklyMenuRepository: WeeklyMenuRepository,
  ) {
    this.mealPlanCategoryCrud = new BaseService<IMealPlanCategoryDocument>(
      mealPlanRepository,
    );
    this.weeklyMenuCrud = new BaseService<IWeeklyMenuDocument>(
      weeklyMenuRepository,
    );
    this.genAI = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  }

  createMealPlanCategory = async (data: MealPlanCategoryType) => {
    const isNameExisting = await this.mealPlanRepository.isMealPlanExisting({
      mealPlanName: data.mealPlanName,
    });
    appAssert(
      !isNameExisting,
      CONFLICT,
      "Meal Plan Name Already Exist.",
      AppErrorCode.MealPlanNameExist,
    );

    const mealPlan = await this.mealPlanRepository.createMealPlan(data);

    const created = mealPlan
      ? mealPlan.createdAt.getTime() === mealPlan.updatedAt.getTime()
      : false;

    return {
      mealPlan,
      created,
    };
  };

  getAllMealPlanCategories = async (options: {
    select: string | string[] | Record<string, 0 | 1>;
    sort: Record<string, SortOrder>;
  }) => {
    return await this.mealPlanRepository.getAllMealPlanCategories({
      filter: {},
      options,
    });
  };

  getMealPlanCategoryById = async ({
    id,
    options,
  }: FindByIdParams<IMealPlanCategoryDocument>) => {
    return await this.mealPlanRepository.getMealPlanCategoryById({
      id,
      options,
    });
  };

  getAllMealPlanOptions = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IMealPlanCategoryDocument>) => {
    return this.mealPlanCategoryCrud.findAllDataInCollection({
      filter,
      options,
    });
  };

  updateMealPlanCategory = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealPlanCategoryDocument>) => {
    const updatedMealPlanCategory =
      await this.mealPlanCategoryCrud.findByIdAndUpdate({
        id,
        update,
        options,
      });
    appAssert(
      updatedMealPlanCategory,
      NOT_FOUND,
      "Meal plan category not found or already deleted",
    );

    return { updatedMealPlanCategory };
  };

  deleteMealPlanCategory = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealPlanCategoryDocument>) => {
    const deletedMealPlanCategory =
      await this.mealPlanCategoryCrud.findByIdAndUpdate({
        id,
        update,
        options,
      });
    appAssert(
      deletedMealPlanCategory,
      NOT_FOUND,
      "Meal plan category not found or already deleted",
    );

    return { deletedMealPlanCategory };
  };

  createWeeklyMenu = async (data: WeeklyMenuValueTypes) => {
    const filter = {
      mealPlanId: data.mealPlanId,
      weekStart: data.weekStart,
    };

    const update = {
      $set: {
        mealPlanId: data.mealPlanId,
        weekStart: data.weekStart,
        weekEnd: data.weekEnd,
        days: data.days,
      },
      $setOnInsert: { status: data.status },
    };

    const weeklyMenu = await this.weeklyMenuRepository.createWeeklyMenu({
      filter,
      update,
    });

    if (weeklyMenu.status === WeeklyMenuStatus.Published) {
      await agenda.now("backfill missing orders", {
        mealPlanId: weeklyMenu.mealPlanId.toString(),
        weekStartISO: weeklyMenu.weekStart,
      });
    }

    return {
      weeklyMenu,
    };
  };

  updateWeeklyMenu = async ({
    id,
    date,
    slots,
    status,
  }: UpdateDaySlotsParams) => {
    const doc = await this.weeklyMenuCrud.findById({
      id,
      options: { lean: false },
    });
    appAssert(doc, NOT_FOUND, "Weekly menu not found");

    const priorStatus = (doc as any).status as WeeklyMenuStatus;

    if (status !== undefined) {
      appAssert(
        [WeeklyMenuStatus.Published, WeeklyMenuStatus.Draft].includes(status),
        NOT_FOUND,
        "Invalid status value",
      );
      (doc as any).status = status;
    }

    const idx = doc.days.findIndex((d) => d.date === date);

    const newDay = { date: date, slots: slots as any };

    if (idx >= 0) {
      doc.days[idx] = newDay as any;
    } else {
      doc.days.push(newDay as any);
    }

    const saved = (await (doc as any).save()) as IWeeklyMenuDocument;

    // Trigger backfill only when transitioning to Published
    if (
      saved.status === WeeklyMenuStatus.Published &&
      priorStatus !== WeeklyMenuStatus.Published
    ) {
      await agenda.now("backfill missing orders", {
        mealPlanId: saved.mealPlanId.toString(),
        weekStartISO: saved.weekStart,
      });
    }

    return saved;
  };

  deleteWeeklyMenu = async (id: string) => {
    const update = {
      isDeleted: true,
      deletedAt: DateTime.now().setZone("Asia/Manila"),
    };

    const options = {
      new: true,
      runValidators: true,
    };

    const deletedWeeklyMenu = await this.weeklyMenuCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });
    appAssert(
      deletedWeeklyMenu,
      NOT_FOUND,
      "Deleted weekly menu not found or Already Deleted",
    );

    return {
      deletedWeeklyMenu,
    };
  };

  fullUpdateWeeklyMenu = async (id: string, data: WeeklyMenuValueTypes) => {
    const doc = await this.weeklyMenuCrud.findById({
      id,
      options: { lean: false },
    });
    appAssert(doc, NOT_FOUND, "Weekly menu not found");

    const priorStatus = (doc as any).status as WeeklyMenuStatus;

    (doc as any).mealPlanId = data.mealPlanId;
    (doc as any).weekStart = data.weekStart;
    (doc as any).weekEnd = data.weekEnd;
    (doc as any).status = data.status;
    (doc as any).days = data.days;

    const saved = (await (doc as any).save()) as IWeeklyMenuDocument;

    if (
      saved.status === WeeklyMenuStatus.Published &&
      priorStatus !== WeeklyMenuStatus.Published
    ) {
      await agenda.now("backfill missing orders", {
        mealPlanId: saved.mealPlanId.toString(),
        weekStartISO: saved.weekStart,
      });
    }

    return saved;
  };

  getWeeklyMenuById = async ({
    id,
    options,
  }: FindByIdParams<IWeeklyMenuDocument>) => {
    return await this.weeklyMenuCrud.findById({ id, options });
  };

  getWeeklyMenuTableData = async (pageIndex: number, pageSize: number) => {
    const options = {
      select: "_id weekStart weekEnd status updatedAt mealPlanId days",
      populate: {
        path: "mealPlanId",
        select: "mealPlanName",
      },
      lean: true,
    };

    const weeklyMenu = await this.weeklyMenuCrud.findPaginatedData({
      filter: {},
      pageIndex,
      pageSize,
      sort: { createAt: 1 },
      options,
    });

    return weeklyMenu;
  };

  getPublishedDaySlots = async (mealPlanId: string, dateISO: String) => {
    const options = {
      lean: true,
    };

    const filter = {
      mealPlanId,
      status: WeeklyMenuStatus.Published,
      weekStart: { $lte: dateISO },
      weekEnd: { $gte: dateISO },
      isDeleted: false,
    };

    const menu = await this.weeklyMenuCrud.findOne({ filter, options });

    if (!menu) return null;

    const day = menu.days.find((d) => d.date === dateISO);

    return day?.slots ?? null;
  };

  generateChatbotQuestionResponse = async ({
    question,
    conversationHistory = [],
  }: ChatbotQuestionParams): Promise<ChatbotResponse> => {
    // Get all active meal plan categories for dynamic context
    const mealPlanCategories = await MealPlanCategoryModel.find({
      status: MealPlanStatusEnum.Active,
    });

    appAssert(
      mealPlanCategories.length > 0,
      NOT_FOUND,
      "No active meal plans available",
    );

    const mealPlanContext = mealPlanCategories.map((plan) => ({
      id: plan._id.toString(),
      name: plan.mealPlanName,
      description: plan.description,
      options: plan.options.map((opt) => ({
        label: opt.label,
        calories: opt.calories,
        mealsPerDay: opt.mealsPerDay,
        pricesPerBundle: opt.pricesPerBundle,
      })),
      dayBundles: plan.dayBundles,
    }));

    const systemPrompt = this.buildChatbotPrompt(mealPlanContext);
    const answer = await this.callGeminiChatbotAPI(
      systemPrompt,
      question,
      conversationHistory,
    );

    return { answer };
  };

  private callGeminiChatbotAPI = async (
    systemPrompt: string,
    question: string,
    conversationHistory: ChatbotMessage[],
  ): Promise<string> => {
    try {
      // Build conversation contents for multi-turn chat
      const contents = [
        { role: "user" as const, parts: [{ text: systemPrompt }] },
        {
          role: "model" as const,
          parts: [
            {
              text: "Understood! I'm BotMeal, the MTGMeal assistant. I'll help answer questions about meal plans, orders, delivery, payments, subscriptions, and cancellations based on the information provided. How can I help you?",
            },
          ],
        },
        // Add conversation history
        ...conversationHistory.map((msg) => ({
          role: (msg.role === "user" ? "user" : "model") as "user" | "model",
          parts: [{ text: msg.content }],
        })),
        // Add the current question
        { role: "user" as const, parts: [{ text: question }] },
      ];

      const response = await this.genAI.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          maxOutputTokens: 2048, // includes the model's thinking tokens
        },
      });

      const text = response?.text;

      appAssert(text, INTERNAL_SERVER_ERROR, "Empty response from AI");

      return text;
    } catch (error: any) {
      console.error("Gemini Chatbot API Error:", error?.message || error);

      return "I'm sorry, I'm having trouble processing your question right now. Please try again later, or check our FAQ section for quick answers about meal plans, delivery, payments, and subscriptions.";
    }
  };

  private buildChatbotPrompt = (
    mealPlanContext: Array<{
      id: string;
      name: string;
      description?: string;
      options: Array<{
        label: string;
        calories: number;
        mealsPerDay: number;
        pricesPerBundle: Array<{ days: number; price: number }>;
      }>;
      dayBundles: number[];
    }>,
  ): string => {
    return `
      You are BotMeal, a friendly and helpful customer support chatbot for MTGMeal — a meal planning and delivery service based in the Philippines.

      Your goal is to answer customer questions accurately using ONLY the information below. If you don't know the answer, politely say you're not sure and suggest contacting support at support@mtgmeal.com.

      Keep responses concise, friendly, and well-formatted. Use bullet points and emojis where appropriate.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      📋 MEAL PLANS (from database)
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      ${mealPlanContext
        .map(
          (plan) => `
      Plan: ${plan.name}
      Description: ${plan.description || "No description"}
      Day Bundles Available: ${plan.dayBundles.join(", ")} days
      Options:
      ${plan.options
        .map(
          (opt) =>
            `  • ${opt.label}: ${opt.calories} cal, ${opt.mealsPerDay} meals/day | Pricing: ${opt.pricesPerBundle.map((p) => `${p.days} days = ₱${p.price}`).join(", ")}`,
        )
        .join("\n")}`,
        )
        .join("\n")}

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      🚚 DELIVERY INFORMATION
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      - Delivery days: Monday to Friday only (no weekends)
      - Business hours: 8:00 AM - 5:00 PM
      - Delivery windows: AM (morning) or PM (afternoon)
      - Delivery types: Local Delivery (to your door) or Store Pickup (no delivery fee)
      - Delivery areas: Select areas with varying delivery fees based on location
      - Delivery fee: Applied based on the customer's delivery area, shown at checkout
      - Meals are prepared in the kitchen the day before delivery
      - Orders go through these stages: Scheduled → In Kitchen → Prepared → Assigned → Out for Delivery → Delivered
      - Riders provide proof of delivery (photo) upon completion

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      💳 PAYMENT INFORMATION
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      - Payment gateway: PayMongo (secure Philippine payment processor)
      - Accepted methods: GCash, Maya (PayMaya), Credit/Debit Card, QRPH (QR Code)
      - Currency: Philippine Peso (₱)
      - Price breakdown at checkout: meal plan cost + delivery fee
      - Store pickup orders have no delivery fee

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      📦 SUBSCRIPTION & ORDERS
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      - Subscriptions always start on a Monday
      - Deliveries run Monday to Friday
      - Daily orders are auto-generated for each business day in the plan
      - Subscription statuses: Active, Cancelled, Completed

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      ❌ CANCELLATION & REFUND POLICY
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      - Customers can request cancellation of active subscriptions anytime
      - Only one pending cancellation request per subscription
      - Cancellation requires admin approval
      - Cancellation reasons: Change of plans, Unsatisfied with service, Too expensive, Found a better option, Personal reasons, Other
      - Pro-rated refund calculation: Refund = (Remaining Days / Total Days) x Total Amount
      - Remaining days = Total days minus days already delivered or cancelled
      - On approval: refund processed via PayMongo, scheduled orders cancelled, confirmation email sent
      - Refund goes back to the original payment method
      - Processing times depend on the bank or e-wallet

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      👤 ACCOUNT & PROFILE
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      - Sign up with email, verify via code, then complete optional health profile
      - Health profile: height, weight, age, gender, activity level, fitness goal, dietary restrictions
      - AI-powered meal plan recommendation based on health profile
      - Multiple delivery addresses supported with GPS map picker
      - Password reset via email verification code
      - Feedback categories: General, Support, Complaint, Suggestion

      IMPORTANT RULES:
      - Only answer questions related to MTGMeal services
      - Do not make up information not provided above
      - If a question is outside your scope, politely redirect to support@mtgmeal.com
      - Never share sensitive data like payment details or personal information
      - Keep responses under 200 words unless more detail is specifically needed`;
  };
}
