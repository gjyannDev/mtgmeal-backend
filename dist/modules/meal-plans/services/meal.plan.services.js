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
                    mealPlanId: weeklyMenu.mealPlanId,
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
                    mealPlanId: saved.mealPlanId,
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
        this.mealPlanCategoryCrud = new BaseService_1.default(mealPlanRepository);
        this.weeklyMenuCrud = new BaseService_1.default(weeklyMenuRepository);
    }
}
exports.default = MealPlanService;
