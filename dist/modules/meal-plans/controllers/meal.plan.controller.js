"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
class MealPlanController {
    constructor(mealPlanService) {
        this.mealPlanService = mealPlanService;
        this.createMealPlanController = (0, catchError_utils_1.default)(async (req, res) => {
            const { mealPlan, created } = await this.mealPlanService.createMealPlanCategory(req.body);
            logs_utils_1.logger.info("Processed meal plan category creation mealPlan=%s created=%d", mealPlan?.id, created);
            return response_utils_1.default.ok(res, mealPlan);
        });
        this.getMealPlanCategoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const categories = await this.mealPlanService.getAllMealPlanCategories({
                select: "-__v -updatedAt -createdAt",
                sort: { createdAt: -1 },
            });
            return res.status(httpStatusCode_1.OK).json({
                success: true,
                count: categories.length,
                data: categories,
            });
        });
        this.getMealPlanCategoryByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.NOT_FOUND, "Meal Plan ID is Required.");
            const options = {
                lean: true,
            };
            const meal_plan = await this.mealPlanService.getMealPlanCategoryById({
                id,
                options,
            });
            (0, appAssert_utils_1.default)(meal_plan, httpStatusCode_1.NOT_FOUND, "Meal plan category not found", "MEAL_PLAN_NOT_FOUND" /* AppErrorCode.MealPlanDoesNotExist */);
            return response_utils_1.default.ok(res, meal_plan);
        });
        this.getAllMealPlanCategoryOptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const options = {
                select: "createdAt _id mealPlanName",
            };
            const category_options = await this.mealPlanService.getAllMealPlanOptions({
                filter: {},
                options,
            });
            (0, appAssert_utils_1.default)(category_options, httpStatusCode_1.NOT_FOUND, "Meal plan category options not found");
            return response_utils_1.default.ok(res, category_options);
        });
        this.createWeeklyMenuController = (0, catchError_utils_1.default)(async (req, res) => {
            const data = req.body;
            const { weeklyMenu } = await this.mealPlanService.createWeeklyMenu(data);
            logs_utils_1.logger.info("Processed weekly menu creation weeklyMenu=%s", weeklyMenu?.id);
            return response_utils_1.default.created(res, weeklyMenu);
        });
        this.updateWeeklyMenuController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const { date, slots, status } = req.body;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.NOT_FOUND, "Missing ID.");
            const isStatusUpdate = typeof status !== "undefined";
            const isDayUpdate = typeof date !== "undefined" && Array.isArray(slots);
            (0, appAssert_utils_1.default)(isStatusUpdate || isDayUpdate, httpStatusCode_1.BAD_REQUEST, "Provide either status or date+slots");
            const updatedWeeklyMenu = await this.mealPlanService.updateWeeklyMenu({
                id,
                date,
                slots,
                status,
            });
            return response_utils_1.default.ok(res, updatedWeeklyMenu);
        });
        this.deleteWeeklyMenuController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            (0, appAssert_utils_1.default)(id, httpStatusCode_1.NOT_FOUND, "Missing ID.");
            const { deletedWeeklyMenu } = await this.mealPlanService.deleteWeeklyMenu(id);
            logs_utils_1.logger.info("Delete weekly menu successfull weeklyMenu=%s", deletedWeeklyMenu);
            return response_utils_1.default.ok(res, deletedWeeklyMenu);
        });
        this.getWeeklyMenuTableDataController = (0, catchError_utils_1.default)(async (req, res) => {
            const pageIndex = Number(req.query.pageIndex ?? 0);
            const pageSize = Number(req.query.pageSize ?? 10);
            const weeklyMenu = await this.mealPlanService.getWeeklyMenuTableData(pageIndex, pageSize);
            return response_utils_1.default.ok(res, weeklyMenu);
        });
        this.getPublishedDaySlotsController = (0, catchError_utils_1.default)(async (req, res) => {
            const { mealPlanId, dateISO } = req.query;
            (0, appAssert_utils_1.default)(mealPlanId && dateISO, httpStatusCode_1.BAD_REQUEST, "Missing mealPlanId or dateISO");
            const slots = await this.mealPlanService.getPublishedDaySlots(mealPlanId, dateISO);
            return response_utils_1.default.ok(res, slots);
        });
    }
}
exports.default = MealPlanController;
