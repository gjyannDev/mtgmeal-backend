"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const meal_plan_types_1 = require("../types/meal.plan.types");
const luxon_1 = require("luxon");
const agenda_client_1 = __importDefault(require("../../../queues/agenda.client"));
const meal_plan_category_model_1 = __importDefault(require("../../../modules/meal-plans/models/meal-plan.category.model"));
const genai_1 = require("@google/genai");
const env_1 = require("../../../config/env");
class MealPlanService {
    constructor(mealPlanRepository, weeklyMenuRepository) {
        this.mealPlanRepository = mealPlanRepository;
        this.weeklyMenuRepository = weeklyMenuRepository;
        this.createMealPlanCategory = async (data) => {
            const isNameExisting = await this.mealPlanRepository.isMealPlanExisting({
                mealPlanName: data.mealPlanName,
            });
            (0, appAssert_utils_1.default)(!isNameExisting, httpStatusCode_1.CONFLICT, "Meal Plan Name Already Exist.", "MEAL_PLAN_NAME_EXIST" /* AppErrorCode.MealPlanNameExist */);
            const mealPlan = await this.mealPlanRepository.createMealPlan(data);
            const created = mealPlan
                ? mealPlan.createdAt.getTime() === mealPlan.updatedAt.getTime()
                : false;
            return {
                mealPlan,
                created,
            };
        };
        this.getAllMealPlanCategories = async (options) => {
            return await this.mealPlanRepository.getAllMealPlanCategories({
                filter: {},
                options,
            });
        };
        this.getMealPlanCategoryById = async ({ id, options, }) => {
            return await this.mealPlanRepository.getMealPlanCategoryById({
                id,
                options,
            });
        };
        this.getAllMealPlanOptions = async ({ filter, options, }) => {
            return this.mealPlanCategoryCrud.findAllDataInCollection({
                filter,
                options,
            });
        };
        this.updateMealPlanCategory = async ({ id, update, options, }) => {
            const updatedMealPlanCategory = await this.mealPlanCategoryCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(updatedMealPlanCategory, httpStatusCode_1.NOT_FOUND, "Meal plan category not found or already deleted");
            return { updatedMealPlanCategory };
        };
        this.deleteMealPlanCategory = async ({ id, update, options, }) => {
            const deletedMealPlanCategory = await this.mealPlanCategoryCrud.findByIdAndUpdate({
                id,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(deletedMealPlanCategory, httpStatusCode_1.NOT_FOUND, "Meal plan category not found or already deleted");
            return { deletedMealPlanCategory };
        };
        this.createWeeklyMenu = async (data) => {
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
            if (weeklyMenu.status === meal_plan_types_1.WeeklyMenuStatus.Published) {
                await agenda_client_1.default.now("backfill missing orders", {
                    mealPlanId: weeklyMenu.mealPlanId.toString(),
                    weekStartISO: weeklyMenu.weekStart,
                });
            }
            return {
                weeklyMenu,
            };
        };
        this.updateWeeklyMenu = async ({ id, date, slots, status, }) => {
            const doc = await this.weeklyMenuCrud.findById({
                id,
                options: { lean: false },
            });
            (0, appAssert_utils_1.default)(doc, httpStatusCode_1.NOT_FOUND, "Weekly menu not found");
            const priorStatus = doc.status;
            if (status !== undefined) {
                (0, appAssert_utils_1.default)([meal_plan_types_1.WeeklyMenuStatus.Published, meal_plan_types_1.WeeklyMenuStatus.Draft].includes(status), httpStatusCode_1.NOT_FOUND, "Invalid status value");
                doc.status = status;
            }
            const idx = doc.days.findIndex((d) => d.date === date);
            const newDay = { date: date, slots: slots };
            if (idx >= 0) {
                doc.days[idx] = newDay;
            }
            else {
                doc.days.push(newDay);
            }
            const saved = (await doc.save());
            // Trigger backfill only when transitioning to Published
            if (saved.status === meal_plan_types_1.WeeklyMenuStatus.Published &&
                priorStatus !== meal_plan_types_1.WeeklyMenuStatus.Published) {
                await agenda_client_1.default.now("backfill missing orders", {
                    mealPlanId: saved.mealPlanId.toString(),
                    weekStartISO: saved.weekStart,
                });
            }
            return saved;
        };
        this.deleteWeeklyMenu = async (id) => {
            const update = {
                isDeleted: true,
                deletedAt: luxon_1.DateTime.now().setZone("Asia/Manila"),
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
            (0, appAssert_utils_1.default)(deletedWeeklyMenu, httpStatusCode_1.NOT_FOUND, "Deleted weekly menu not found or Already Deleted");
            return {
                deletedWeeklyMenu,
            };
        };
        this.fullUpdateWeeklyMenu = async (id, data) => {
            const doc = await this.weeklyMenuCrud.findById({
                id,
                options: { lean: false },
            });
            (0, appAssert_utils_1.default)(doc, httpStatusCode_1.NOT_FOUND, "Weekly menu not found");
            const priorStatus = doc.status;
            doc.mealPlanId = data.mealPlanId;
            doc.weekStart = data.weekStart;
            doc.weekEnd = data.weekEnd;
            doc.status = data.status;
            doc.days = data.days;
            const saved = (await doc.save());
            if (saved.status === meal_plan_types_1.WeeklyMenuStatus.Published &&
                priorStatus !== meal_plan_types_1.WeeklyMenuStatus.Published) {
                await agenda_client_1.default.now("backfill missing orders", {
                    mealPlanId: saved.mealPlanId.toString(),
                    weekStartISO: saved.weekStart,
                });
            }
            return saved;
        };
        this.getWeeklyMenuById = async ({ id, options, }) => {
            return await this.weeklyMenuCrud.findById({ id, options });
        };
        this.getWeeklyMenuTableData = async (pageIndex, pageSize) => {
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
        this.getPublishedDaySlots = async (mealPlanId, dateISO) => {
            const options = {
                lean: true,
            };
            const filter = {
                mealPlanId,
                status: meal_plan_types_1.WeeklyMenuStatus.Published,
                weekStart: { $lte: dateISO },
                weekEnd: { $gte: dateISO },
                isDeleted: false,
            };
            const menu = await this.weeklyMenuCrud.findOne({ filter, options });
            if (!menu)
                return null;
            const day = menu.days.find((d) => d.date === dateISO);
            return day?.slots ?? null;
        };
        this.generateChatbotQuestionResponse = async ({ question, conversationHistory = [], }) => {
            // Get all active meal plan categories for dynamic context
            const mealPlanCategories = await meal_plan_category_model_1.default.find({
                status: meal_plan_types_1.MealPlanStatusEnum.Active,
            });
            (0, appAssert_utils_1.default)(mealPlanCategories.length > 0, httpStatusCode_1.NOT_FOUND, "No active meal plans available");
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
            const answer = await this.callGeminiChatbotAPI(systemPrompt, question, conversationHistory);
            return { answer };
        };
        this.callGeminiChatbotAPI = async (systemPrompt, question, conversationHistory) => {
            try {
                // Build conversation contents for multi-turn chat
                const contents = [
                    { role: "user", parts: [{ text: systemPrompt }] },
                    {
                        role: "model",
                        parts: [
                            {
                                text: "Understood! I'm BotMeal, the MTGMeal assistant. I'll help answer questions about meal plans, orders, delivery, payments, subscriptions, and cancellations based on the information provided. How can I help you?",
                            },
                        ],
                    },
                    // Add conversation history
                    ...conversationHistory.map((msg) => ({
                        role: (msg.role === "user" ? "user" : "model"),
                        parts: [{ text: msg.content }],
                    })),
                    // Add the current question
                    { role: "user", parts: [{ text: question }] },
                ];
                const response = await this.genAI.models.generateContent({
                    model: "gemini-2.5-flash-lite",
                    contents,
                    config: {
                        temperature: 0.7,
                        maxOutputTokens: 512,
                    },
                });
                const text = response?.text;
                (0, appAssert_utils_1.default)(text, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Empty response from AI");
                return text;
            }
            catch (error) {
                console.error("Gemini Chatbot API Error:", error?.message || error);
                return "I'm sorry, I'm having trouble processing your question right now. Please try again later, or check our FAQ section for quick answers about meal plans, delivery, payments, and subscriptions.";
            }
        };
        this.buildChatbotPrompt = (mealPlanContext) => {
            return `
      You are BotMeal, a friendly and helpful customer support chatbot for MTGMeal — a meal planning and delivery service based in the Philippines.

      Your goal is to answer customer questions accurately using ONLY the information below. If you don't know the answer, politely say you're not sure and suggest contacting support at support@mtgmeal.com.

      Keep responses concise, friendly, and well-formatted. Use bullet points and emojis where appropriate.

      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      📋 MEAL PLANS (from database)
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      ${mealPlanContext
                .map((plan) => `
      Plan: ${plan.name}
      Description: ${plan.description || "No description"}
      Day Bundles Available: ${plan.dayBundles.join(", ")} days
      Options:
      ${plan.options
                .map((opt) => `  • ${opt.label}: ${opt.calories} cal, ${opt.mealsPerDay} meals/day | Pricing: ${opt.pricesPerBundle.map((p) => `${p.days} days = ₱${p.price}`).join(", ")}`)
                .join("\n")}`)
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
        this.mealPlanCategoryCrud = new BaseService_1.default(mealPlanRepository);
        this.weeklyMenuCrud = new BaseService_1.default(weeklyMenuRepository);
        this.genAI = new genai_1.GoogleGenAI({ apiKey: env_1.GEMINI_API_KEY });
    }
}
exports.default = MealPlanService;
