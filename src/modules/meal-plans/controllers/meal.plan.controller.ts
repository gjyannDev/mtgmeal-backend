import response from "@/utils/response.utils";
import AppErrorCode from "../../../constants/appErrorCode";
import { BAD_REQUEST, NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import MealPlanService from "@/modules/meal-plans/services/meal.plan.services";
import { DateTime } from "luxon";

export default class MealPlanController {
  constructor(private readonly mealPlanService: MealPlanService) {}

  createMealPlanController = catchErrors(async (req, res) => {
    const { mealPlan, created } =
      await this.mealPlanService.createMealPlanCategory(req.body);
    logger.info(
      "Processed meal plan category creation mealPlan=%s created=%d",
      mealPlan?.id,
      created,
    );

    return response.ok(res, mealPlan);
  });

  getMealPlanCategoryController = catchErrors(async (req, res) => {
    const categories = await this.mealPlanService.getAllMealPlanCategories({
      select: "-__v -updatedAt -createdAt",
      sort: { createdAt: -1 },
    });

    return res.status(OK).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  });

  getMealPlanCategoryByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, NOT_FOUND, "Meal Plan ID is Required.");

    const options = {
      lean: true,
    };

    const meal_plan = await this.mealPlanService.getMealPlanCategoryById({
      id,
      options,
    });
    appAssert(
      meal_plan,
      NOT_FOUND,
      "Meal plan category not found",
      AppErrorCode.MealPlanDoesNotExist,
    );

    return response.ok(res, meal_plan);
  });

  getAllMealPlanCategoryOptionsController = catchErrors(async (req, res) => {
    const options = {
      select: "createdAt _id mealPlanName",
    };

    const category_options = await this.mealPlanService.getAllMealPlanOptions({
      filter: {},
      options,
    });
    appAssert(
      category_options,
      NOT_FOUND,
      "Meal plan category options not found",
    );

    return response.ok(res, category_options);
  });

  updateMealPlanCategoryController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;
    const options = { new: true, runValidators: true };

    const { updatedMealPlanCategory } =
      await this.mealPlanService.updateMealPlanCategory({
        id,
        update: data,
        options,
      });
    logger.info(
      "Processed meal plan category update mealPlan=%s",
      updatedMealPlanCategory?._id,
    );

    return response.ok(res, updatedMealPlanCategory);
  });

  deleteMealPlanCategoryController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const options = { new: true, runValidators: true };

    const { deletedMealPlanCategory } =
      await this.mealPlanService.deleteMealPlanCategory({
        id,
        update: {
          isDeleted: true,
          deletedAt: DateTime.now().setZone("Asia/Manila"),
        },
        options,
      });
    logger.info(
      "Processed meal plan category delete mealPlan=%s",
      deletedMealPlanCategory?._id,
    );

    return response.ok(res, deletedMealPlanCategory);
  });

  createWeeklyMenuController = catchErrors(async (req, res) => {
    const data = req.body;

    const { weeklyMenu } = await this.mealPlanService.createWeeklyMenu(data);
    logger.info("Processed weekly menu creation weeklyMenu=%s", weeklyMenu?.id);

    return response.created(res, weeklyMenu);
  });

  updateWeeklyMenuController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const { date, slots, status } = req.body;

    appAssert(id, NOT_FOUND, "Missing ID.");
    const isStatusUpdate = typeof status !== "undefined";
    const isDayUpdate = typeof date !== "undefined" && Array.isArray(slots);
    appAssert(
      isStatusUpdate || isDayUpdate,
      BAD_REQUEST,
      "Provide either status or date+slots",
    );

    const updatedWeeklyMenu = await this.mealPlanService.updateWeeklyMenu({
      id,
      date,
      slots,
      status,
    });

    return response.ok(res, updatedWeeklyMenu);
  });

  deleteWeeklyMenuController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, NOT_FOUND, "Missing ID.");

    const { deletedWeeklyMenu } =
      await this.mealPlanService.deleteWeeklyMenu(id);
    logger.info(
      "Delete weekly menu successfull weeklyMenu=%s",
      deletedWeeklyMenu,
    );

    return response.ok(res, deletedWeeklyMenu);
  });

  fullUpdateWeeklyMenuController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;

    appAssert(id, NOT_FOUND, "Missing ID.");

    const updatedWeeklyMenu = await this.mealPlanService.fullUpdateWeeklyMenu(
      id,
      data,
    );
    logger.info(
      "Full update weekly menu successfull weeklyMenu=%s",
      updatedWeeklyMenu?._id,
    );

    return response.ok(res, updatedWeeklyMenu);
  });

  getWeeklyMenuByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, NOT_FOUND, "Missing ID.");

    const options = {
      lean: true,
      populate: [
        {
          path: "mealPlanId",
          select: "mealPlanName",
        },
        {
          path: "days.slots.mealId",
          select: "mealName ingredientEntry",
          populate: {
            path: "ingredientEntry.ingredientId",
            select: "itemName unit",
          },
        },
      ],
    };

    const weeklyMenu = await this.mealPlanService.getWeeklyMenuById({
      id,
      options,
    });
    appAssert(weeklyMenu, NOT_FOUND, "Weekly menu not found");

    return response.ok(res, weeklyMenu);
  });

  getWeeklyMenuTableDataController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const weeklyMenu = await this.mealPlanService.getWeeklyMenuTableData(
      pageIndex,
      pageSize,
    );

    return response.ok(res, weeklyMenu);
  });

  getPublishedDaySlotsController = catchErrors(async (req, res) => {
    const { mealPlanId, dateISO } = req.query;
    appAssert(
      mealPlanId && dateISO,
      BAD_REQUEST,
      "Missing mealPlanId or dateISO",
    );

    const slots = await this.mealPlanService.getPublishedDaySlots(
      mealPlanId as string,
      dateISO as string,
    );

    return response.ok(res, slots);
  });

  chatbotQuestionController = catchErrors(async (req, res) => {
    const { question, conversationHistory } = req.body;

    const result = await this.mealPlanService.generateChatbotQuestionResponse({
      question,
      conversationHistory,
    });

    return response.ok(res, result, "Chatbot response generated successfully");
  });
}
