import {
  FindAllDataInCollectionParams,
  FindByIdAndUpdateParams,
  FindByIdParams,
} from "@/shared/types/db-types";
import { SortOrder } from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT, NOT_FOUND } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import {
  MealPlanCategoryType,
  WeeklyMenuValueTypes,
} from "../meal.plan.schema";
import {
  IMealPlanCategoryDocument,
  IWeeklyMenuDocument,
  UpdateDaySlotsParams,
  WeeklyMenuStatus,
} from "../types/meal.plan.types";
import WeeklyMenuRepository from "@/modules/meal-plans/repository/weekly.menu.repository";
import MealPlanRepository from "@/modules/meal-plans/repository/meal.plan.repository";
import { DateTime } from "luxon";
import agenda from "@/queues/agenda.client";

export default class MealPlanService {
  private readonly mealPlanCategoryCrud: BaseService<IMealPlanCategoryDocument>;
  private readonly weeklyMenuCrud: BaseService<IWeeklyMenuDocument>;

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
        mealPlanId: weeklyMenu.mealPlanId,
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
        mealPlanId: saved.mealPlanId,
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
        mealPlanId: saved.mealPlanId,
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
}
