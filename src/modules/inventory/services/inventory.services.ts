import ItemRepository from "@/modules/inventory/repository/item.repository";
import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT, NOT_FOUND } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import {
  FindByIdAndUpdateParams,
  FindPaginatedDataParams,
} from "../../../shared/types/db-types";
import appAssert from "../../../utils/appAssert.utils";
import { ItemValueType, MealValueType } from "../inventory.schema";
import MealRepository from "../repository/meal.repository";
import { IItemsDocument, IMealsDocument } from "../types/inventory.types";

export default class InventoryService {
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly mealCrud: BaseService<IMealsDocument>;

  constructor(
    private readonly itemRepository: ItemRepository,
    private readonly mealRepository: MealRepository
  ) {
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.mealCrud = new BaseService<IMealsDocument>(mealRepository);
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
      ? deletedItem.createdAt.getTime() === deletedItem.updatedAt.getTime()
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

  deleteMeal = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<IMealsDocument>) => {
    const deletedMeal = await this.mealCrud.findByIdAndUpdate({
      id,
      update,
      options,
    });
    appAssert(
      deletedMeal,
      NOT_FOUND,
      "Deleted meal not found or Already Deleted"
    );

    if (deletedMeal.isDeleted) {
      return {
        alreadyDeleted: true,
        deletedMeal,
      };
    }

    const deleted = deletedMeal
      ? deletedMeal.createdAt.getTime() === deletedMeal.updatedAt.getTime()
      : false;

    return {
      deletedMeal,
      deleted,
    };
  };
}
