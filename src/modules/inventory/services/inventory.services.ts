import ItemRepository from "@/modules/inventory/repository/item.repository";
import MealCategoryRepository from "@/modules/inventory/repository/meal-category.repository";
import StockAdjustmentRepository from "@/modules/inventory/repository/stock-adjustment.repository";
import {
  IStockAdjustmentDocument,
  StockAdjustmentTypeEnum,
} from "@/modules/inventory/types/stock-adjustment.types";
import { StockAdjustmentValueType } from "@/modules/inventory/inventory.schema";
import MealPlanMealRespository from "@/modules/meal-plans/repository/meal-plan.meal.repository";
import { IMealPlanMealDocument } from "@/modules/meal-plans/types/meal.plan.types";
import mongoose from "mongoose";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  BAD_REQUEST,
  CONFLICT,
  NOT_FOUND,
} from "../../../constants/httpStatusCode";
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
import { slotToCategoryName } from "../utils/inventory.utils";
import {
  IItemsDocument,
  IMealCategoryDocument,
  IMealsDocument,
  UnitEnum,
} from "../types/inventory.types";
import {
  buildSkuBase,
  getUnitCategory,
} from "@/modules/inventory/utils/inventory.utils";

export default class InventoryService {
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly mealCrud: BaseService<IMealsDocument>;
  private readonly mealCategoryCrud: BaseService<IMealCategoryDocument>;
  private readonly mealPlanMealCrud: BaseService<IMealPlanMealDocument>;
  private readonly stockAdjustmentCrud: BaseService<IStockAdjustmentDocument>;

  private skuExists = async (sku: string) => {
    const found = await this.itemCrud.findOne({
      filter: { sku, isDeleted: false } as any,
      options: { select: "_id", lean: true } as any,
    });
    return !!found;
  };

  private async assertMealIngredientUnitsCompatible(
    ingredientEntry: Array<{
      ingredientId: any;
      unit: UnitEnum;
      quantity: number;
    }>,
  ) {
    if (!ingredientEntry || ingredientEntry.length === 0) return;

    const ingredientIds = ingredientEntry.map((i) => i.ingredientId);

    // DB is the source-of-truth for ingredient units.
    const items = await this.itemCrud.findAllDataInCollection({
      filter: { _id: { $in: ingredientIds } } as any,
      options: { select: "_id itemName unit", lean: true } as any,
    });

    const itemById = new Map<string, any>();
    for (const item of items as any[]) {
      itemById.set(String(item._id), item);
    }

    for (const ing of ingredientEntry) {
      const item = itemById.get(String(ing.ingredientId));

      appAssert(
        item,
        BAD_REQUEST,
        `Ingredient not found: ${String(ing.ingredientId)}`,
      );

      const itemCategory = getUnitCategory(item.unit);
      const mealCategory = getUnitCategory(ing.unit);

      // Allow conversion ONLY within the same category.
      // This also enforces: count (pc/pcs) never mixes with mass/volume.
      appAssert(
        itemCategory === mealCategory,
        BAD_REQUEST,
        `Unit mismatch for "${item.itemName}". Item unit is "${item.unit}" (${itemCategory}) but meal provided "${ing.unit}" (${mealCategory}).`,
      );
    }
  }

  private async assertNoIngredientUnitChangeOnUpdate(params: {
    mealId: string | any;
    nextIngredientEntry: Array<{
      ingredientId: any;
      unit: UnitEnum;
      quantity: number;
    }>;
  }) {
    const { mealId, nextIngredientEntry } = params;
    if (!nextIngredientEntry || nextIngredientEntry.length === 0) return;

    const currentMeal = await this.mealCrud.findById({
      id: mealId,
      options: { select: "ingredientEntry", lean: true } as any,
    });
    appAssert(currentMeal, NOT_FOUND, "Meal not found.");

    const currentUnitByIngredientId = new Map<string, UnitEnum>();
    for (const ing of (currentMeal as any).ingredientEntry ?? []) {
      currentUnitByIngredientId.set(String(ing.ingredientId), ing.unit);
    }

    // Hard rule: if ingredient already exists on the meal, unit must not change.
    for (const nextIng of nextIngredientEntry) {
      const key = String(nextIng.ingredientId);
      const currentUnit = currentUnitByIngredientId.get(key);
      if (!currentUnit) continue; // new ingredient being added is allowed

      appAssert(
        currentUnit === nextIng.unit,
        BAD_REQUEST,
        `You cannot change unit for an existing ingredient (${key}). Current unit is "${currentUnit}" but provided "${nextIng.unit}".`,
      );
    }
  }

  constructor(
    private readonly itemRepository: ItemRepository,
    private readonly mealRepository: MealRepository,
    private readonly mealCategoryRepository: MealCategoryRepository,
    private readonly mealPlanMealRepository: MealPlanMealRespository,
    private readonly stockAdjustmentRepository: StockAdjustmentRepository,
  ) {
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.mealCrud = new BaseService<IMealsDocument>(mealRepository);
    this.mealCategoryCrud = new BaseService<IMealCategoryDocument>(
      mealCategoryRepository,
    );
    this.mealPlanMealCrud = new BaseService<IMealPlanMealDocument>(
      mealPlanMealRepository,
    );
    this.stockAdjustmentCrud = new BaseService<IStockAdjustmentDocument>(
      stockAdjustmentRepository,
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
      AppErrorCode.ItemNameExist,
    );

    // Normalize or auto-generate SKU if missing
    const normalizedSku = (data as any).sku
      ? String((data as any).sku).trim()
      : "";
    if (!normalizedSku) {
      (data as any).sku = await this.generateUniqueSku(data.itemName);
    } else {
      (data as any).sku = normalizedSku.toUpperCase();
    }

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
      "Deleted item not found or Already Deleted",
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
      AppErrorCode.MealNameExist,
    );

    // Allow conversion later, but only if ingredient units are compatible by category.
    await this.assertMealIngredientUnitsCompatible(data.ingredientEntry as any);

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
    // If the client updates the recipe, enforce:
    // 1) unit must not change for existing ingredients (hard rule)
    // 2) ingredient unit category must match the Item's unit category (conversion-safe)
    const nextIngredientEntry = (update as any)?.ingredientEntry;
    if (nextIngredientEntry) {
      await this.assertNoIngredientUnitChangeOnUpdate({
        mealId: id,
        nextIngredientEntry,
      });
      await this.assertMealIngredientUnitsCompatible(nextIngredientEntry);
    }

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
          "Deleted meal not found or Already Deleted",
        );

        const deleted = deletedMeal
          ? deletedMeal.createdAt.getTime() === deletedMeal.updatedAt.getTime()
          : false;

        return {
          deletedMeal,
          deleted,
        };
      },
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
      AppErrorCode.MealCategoryExist,
    );

    const mealCategory =
      await this.mealCategoryRepository.createMealCategory(data);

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
      "Deleted meal category not found or Already Deleted",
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
      "Deleted macros not found or Already Deleted",
    );

    return deletedMacros;
  };

  getMealOptions = async (slot?: string) => {
    const options = {
      select: "_id mealName createdAt",
    };

    const filter: Record<string, unknown> = {};

    if (slot) {
      const categoryName = slotToCategoryName(slot);
      appAssert(categoryName, BAD_REQUEST, `Invalid slot: ${slot}`);

      const category = await this.mealCategoryCrud.findOne({
        filter: { name: categoryName },
        options: { lean: true },
      });
      appAssert(
        category,
        NOT_FOUND,
        `Meal category not found for slot: ${slot}`,
      );

      filter.mealCategoryId = category._id;
    }

    return this.mealCrud.findAllDataInCollection({ filter, options });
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
      allergenTags: meal.allergenTags ?? [],
      ingredients: (meal.ingredientEntry ?? []).map((ing: any) => ({
        ingredientId: ing.ingredientId,
        ingredientName: ing.ingredientName,
        quantity: ing.quantity,
        unit: ing.unit,
      })),
    };
  };

  adjustStock = async (data: StockAdjustmentValueType) => {
    const item = await this.itemCrud.findById({
      id: data.itemId as any,
      options: { lean: true },
    });
    appAssert(item, NOT_FOUND, "Item not found.");

    const previousStock = item.currentStock;
    const isStockIn = data.type === StockAdjustmentTypeEnum.StockIn;
    const newStock = isStockIn
      ? previousStock + data.quantity
      : previousStock - data.quantity;

    appAssert(
      newStock >= 0,
      BAD_REQUEST,
      `Insufficient stock. Current stock is ${previousStock} ${item.unit}, cannot deduct ${data.quantity} ${item.unit}.`,
    );

    return this.itemCrud.withTransaction(async (session) => {
      const updatedItem = await this.itemCrud.findByIdAndUpdate({
        id: data.itemId as any,
        update: { currentStock: newStock, reorderLevel: item.reorderLevel },
        options: { new: true, runValidators: true, session },
      });

      const adjustmentLog = await this.stockAdjustmentCrud.create(
        {
          itemId: data.itemId,
          type: data.type,
          quantity: data.quantity,
          unit: item.unit,
          reason: data.reason,
          notes: data.notes,
          previousStock,
          newStock,
        } as Partial<IStockAdjustmentDocument>,
        session,
      );

      return {
        updatedItem,
        adjustmentLog,
      };
    });
  };

  generateUniqueSku = async (itemName: string) => {
    const base = buildSkuBase(itemName);
    // Try a few random candidates before falling back to timestamp
    for (let i = 0; i < 5; i++) {
      const candidate = `${base}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;

      const exists = await this.skuExists(candidate);

      if (!exists) return candidate;
    }

    return `${base}-${Date.now().toString(36).toUpperCase()}`;
  };
}
