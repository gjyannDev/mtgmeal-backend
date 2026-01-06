import ItemRepository from "@/modules/inventory/repository/item.repository";
import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import { IMealPlanMealDocument } from "@/modules/meal-plans/types/meal.plan.types";
import mongoose from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT, NOT_FOUND } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import {
  DeleteByIdParams,
  DeleteManyParams,
  FindAllDataInCollectionParams,
  FindByIdAndUpdateParams,
  FindByIdParams,
  FindOneAndUpdateParams,
  FindOneParams,
  FindPaginatedDataParams,
} from "../../../shared/types/db-types";
import appAssert from "../../../utils/appAssert.utils";
import {
  ItemValueType,
  MealCategoryValueType,
  MealValueType,
} from "../inventory.schema";
import MealRepository from "../repository/meal.repository";
import {
  IItemsDocument,
  IMealCategoryDocument,
  IMealsDocument,
} from "../types/inventory.types";

export default class InventoryService {
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly mealCrud: BaseService<IMealsDocument>;
  private readonly mealCategoryCrud: BaseService<IMealCategoryDocument>;
  private readonly mealPlanMealCrud: BaseService<IMealPlanMealDocument>;

  constructor(
    private readonly itemRepository: ItemRepository,
    private readonly mealRepository: MealRepository,
    private readonly mealCategoryRepository: MealCategoryRepository,
    private readonly mealPlanMealRepository: MealPlanMealRespository
  ) {
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.mealCrud = new BaseService<IMealsDocument>(mealRepository);
    this.mealCategoryCrud = new BaseService<IMealCategoryDocument>(
      mealCategoryRepository
    );
    this.mealPlanMealCrud = new BaseService<IMealPlanMealDocument>(
      mealPlanMealRepository
    );
  }

  createItem = async (data: ItemValueType) => {
    const isItemExisting = await this.itemRepository.isItemExisting({
      itemName: data.itemName,
    });
    appAssert(
      !isItemExisting,
      CONFLICT,
      "Item Name Already Exist.",
      AppErrorCode.ItemNameExist
    );

    const item = await this.itemRepository.createItem(data);

    const created = item
      ? item.createdAt.getTime() === item.updatedAt.getTime()
      : false;

    return {
      item,
      created,
    };
  };

  updateItem = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IItemsDocument>) => {
    const updatedItem = await this.itemCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });

    const updated = updatedItem
      ? updatedItem.createdAt.getTime() === updatedItem.updatedAt.getTime()
      : false;

    return {
      updatedItem,
      updated,
    };
  };

  deleteItem = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IItemsDocument>) => {
    const deletedItem = await this.itemCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });
    appAssert(
      deletedItem,
      NOT_FOUND,
      "Deleted item not found or Already Deleted"
    );

    if (deletedItem.isDeleted) {
      return {
        alreadyDeleted: true,
        deletedItem,
      };
    }

    const deleted = deletedItem
      ? deletedItem.updatedAt.getTime() > deletedItem.createdAt.getTime()
      : false;

    return {
      deletedItem,
      deleted,
    };
  };

  getTableItemData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<IItemsDocument>) => {
    return this.itemCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  };

  createMeal = async (data: MealValueType) => {
    const isMealExisting = await this.mealRepository.isMealExisting({
      mealName: data.mealName,
    });
    appAssert(
      !isMealExisting,
      CONFLICT,
      "Meal Name Already Exist.",
      AppErrorCode.MealNameExist
    );

    const meal = await this.mealRepository.createMeal(data);

    const created = meal
      ? meal.createdAt.getTime() === meal.updatedAt.getTime()
      : false;

    return {
      meal,
      created,
    };
  };

  updateMeal = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealsDocument>) => {
    const updatedMeal = await this.mealCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });

    const updated = updatedMeal
      ? updatedMeal.createdAt.getTime() === updatedMeal.updatedAt.getTime()
      : false;

    return {
      updatedMeal,
      updated,
    };
  };

  deleteMealAndCascadeMacros = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealsDocument>) => {
    return this.mealCrud.withTransaction(
      async (session, registerPostCommit) => {
        const current = await this.mealCrud.findById({
          id,
          options: { lean: true },
        });
        appAssert(current, NOT_FOUND, "Meal not found.");

        if ((current as any).isDeleted) {
          return {
            alreadyDeleted: true,
            deletedMeal: current,
            deleted: false,
          };
        }

        const filter = {
          mealId: new mongoose.Types.ObjectId(id),
        };

        await this.deleteMacros({ filter, session });

        const deletedMeal = await this.mealCrud.findByIdAndUpdate({
          id,
          update,
          options: {
            ...options,
            session,
          },
        });
        appAssert(
          deletedMeal,
          NOT_FOUND,
          "Deleted meal not found or Already Deleted"
        );

        const deleted = deletedMeal
          ? deletedMeal.createdAt.getTime() === deletedMeal.updatedAt.getTime()
          : false;

        return {
          deletedMeal,
          deleted,
        };
      }
    );
  };

  getTableMealData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<IMealsDocument>) => {
    return this.mealCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  };

  createMealCategory = async (data: MealCategoryValueType) => {
    const isCategoryExisting =
      await this.mealCategoryRepository.isMealCategoryExisting({
        name: data.name,
      });
    appAssert(
      !isCategoryExisting,
      CONFLICT,
      "Category Already Exist.",
      AppErrorCode.MealCategoryExist
    );

    const mealCategory = await this.mealCategoryRepository.createMealCategory(
      data
    );

    const created = mealCategory
      ? mealCategory.createdAt.getTime() === mealCategory.updatedAt.getTime()
      : false;

    return {
      mealCategory,
      created,
    };
  };

  updateMealCategory = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealCategoryDocument>) => {
    const updateMealCategory = await this.mealCategoryCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });

    const updated = updateMealCategory
      ? updateMealCategory.createdAt.getTime() ===
        updateMealCategory.updatedAt.getTime()
      : false;

    return {
      updateMealCategory,
      updated,
    };
  };

  deleteMealCategory = async ({
    id,
    session,
  }: DeleteByIdParams<IMealCategoryDocument>) => {
    const deletedMealCategory = await this.mealCategoryCrud.deleteById({
      id,
      session,
    });
    appAssert(
      deletedMealCategory,
      NOT_FOUND,
      "Deleted meal category not found or Already Deleted"
    );

    const deleted = deletedMealCategory
      ? deletedMealCategory.createdAt.getTime() ===
        deletedMealCategory.updatedAt.getTime()
      : false;

    return {
      deletedMealCategory,
      deleted,
    };
  };

  getTableMealCategoryData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<IMealCategoryDocument>) => {
    return this.mealCategoryCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  };

  getAllMealCategoryOptions = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IMealCategoryDocument>) => {
    return this.mealCategoryCrud.findAllDataInCollection({ filter, options });
  };

  assignMacrosMealPlanMeal = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<IMealPlanMealDocument>) => {
    const assigned_macros =
      await this.mealPlanMealRepository.upsertByPlanAndMeal({
        filter,
        update,
        session,
      });

    const created = assigned_macros
      ? assigned_macros.createdAt.getTime() ===
        assigned_macros.updatedAt.getTime()
      : false;

    return {
      assigned_macros,
      created,
    };
  };

  getItemOptions = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IItemsDocument>) => {
    return this.itemCrud.findAllDataInCollection({ filter, options });
  };

  getItemById = async ({ id, options }: FindByIdParams<IItemsDocument>) => {
    return this.itemCrud.findById({ id, options });
  };

  getMealPlanMacrosById = async ({
    filter,
    options,
  }: FindOneParams<IMealPlanMealDocument>) => {
    return this.mealPlanMealCrud.findOne({ filter, options });
  };

  updateMacros = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealPlanMealDocument>) => {
    const updateMacros = await this.mealPlanMealCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });

    const updated = updateMacros
      ? updateMacros.createdAt.getTime() === updateMacros.updatedAt.getTime()
      : false;

    return {
      updateMacros,
      updated,
    };
  };

  getAllMacrosPerMealId = async ({
    filter,
    options,
  }: FindAllDataInCollectionParams<IMealPlanMealDocument>) => {
    return await this.mealPlanMealCrud.findAllDataInCollection({
      filter,
      options,
    });
  };

  deleteMacros = async ({
    filter,
    session,
  }: DeleteManyParams<IMealPlanMealDocument>) => {
    const deletedMacros = await this.mealPlanMealCrud.deleteMany({
      filter,
      session,
    });
    appAssert(
      deletedMacros,
      NOT_FOUND,
      "Deleted macros not found or Already Deleted"
    );

    return deletedMacros;
  };

  getMealOptions = async () => {
    const options = {
      select: "_id mealName createdAt",
    };

    return this.mealCrud.findAllDataInCollection({ filter: {}, options });
  };

  buildMealSnapShot = async (mealId: string, mealPlanId: string) => {
    const options = {
      lean: true,
    };

    const meal = await this.mealCrud.findById({
      id: mealId,
      options,
    });
    appAssert(meal, NOT_FOUND, "Meal not found for snapshot.");

    const nutritional = await this.mealPlanMealCrud.findOne({
      filter: {
        mealPlanId: new mongoose.Types.ObjectId(mealPlanId),
        mealId: new mongoose.Types.ObjectId(mealId),
      },
      options: {
        lean: true,
      },
    });
    appAssert(nutritional, NOT_FOUND, "Nutritional not found for snapshot.");

    return {
      mealId: meal._id,
      mealName: meal.mealName,
      mealCategoryId: meal.mealCategoryId,
      nutritional: nutritional.nutritional,
      ingredients: (meal.ingredientEntry ?? []).map((ing: any) => ({
        ingredientId: ing.ingredientId,
        ingredientName: ing.ingredientName,
        quantity: ing.quantity,
        unit: ing.unit,
      })),
    };
  };
}
