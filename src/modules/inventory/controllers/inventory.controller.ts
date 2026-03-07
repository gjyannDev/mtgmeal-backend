import { NOT_FOUND } from "@/constants/httpStatusCode";
import { MacrosByMealIdQuerySchema } from "@/modules/inventory/inventory.schema";
import appAssert from "@/utils/appAssert.utils";
import { DateTime } from "luxon";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import response from "../../../utils/response.utils";
import InventoryService from "../services/inventory.services";

export default class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  createItemController = catchErrors(async (req, res) => {
    const data = req.body;

    const { item, created } = await this.inventoryService.createItem(data);
    logger.info(
      "Processed item creation item=%s created=%d",
      item?.id,
      created,
    );

    return response.created(res, item);
  });

  updateItemController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;

    const options = {
      new: true,
      runValidators: true,
    };

    const { updatedItem, updated } = await this.inventoryService.updateItem({
      id,
      update: data,
      options,
    });
    logger.info(
      "Update item successfull item=%s updated=%d",
      updatedItem?.id,
      updated,
    );

    return response.ok(res, updatedItem);
  });

  //TODO: Make sure that you should not delete an item that is included in a meal.
  deleteItemController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };

    const options = {
      new: true,
      runValidators: true,
    };

    const { deletedItem, deleted } = await this.inventoryService.deleteItem({
      id,
      update: {
        isDeleted: true,
        deletedAt: DateTime.now().setZone("Asia/Manila"),
      },
      options,
    });
    logger.info(
      "Delete item successfull item=%s deleted=%d",
      deletedItem?.id,
      deleted,
    );

    return response.ok(res, deletedItem);
  });

  getAllItemController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);
    const { itemName, itemCategory, stockStatus } = req.query as {
      itemName?: string;
      itemCategory?: string;
      stockStatus?: string;
    };

    const filter: Record<string, unknown> = { isDeleted: false };
    if (itemName) filter.itemName = { $regex: itemName, $options: "i" };
    if (itemCategory) filter.itemCategory = itemCategory;
    if (stockStatus) filter.stockStatus = stockStatus;

    const options = {
      select:
        "_id itemName unit itemUnit createdAt sku itemCategory unitCost reorderLevel currentStock stockStatus expirationDate",
      lean: true,
    };

    const itemsData = await this.inventoryService.getTableItemData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options,
    });

    return response.ok(res, itemsData);
  });

  createMealController = catchErrors(async (req, res) => {
    const data = req.body;

    const { meal, created } = await this.inventoryService.createMeal(data);
    logger.info(
      "Processed meal creation meal=%s created=%d",
      meal?.id,
      created,
    );

    return response.created(res, meal);
  });

  updateMealController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;

    const options = {
      new: true,
      runValidators: true,
    };

    const { updatedMeal, updated } = await this.inventoryService.updateMeal({
      id,
      update: data,
      options,
    });
    logger.info(
      "Update item successfull meal=%s updated=%d",
      updatedMeal?.id,
      updated,
    );

    return response.ok(res, updatedMeal);
  });

  deleteMealAndCascadeMacrosController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };

    const options = {
      new: true,
      runValidators: true,
    };

    const { deletedMeal, deleted } =
      await this.inventoryService.deleteMealAndCascadeMacros({
        id,
        update: {
          isDeleted: true,
          deletedAt: DateTime.now().setZone("Asia/Manila"),
        },
        options,
      });
    logger.info(
      "Delete item successfull meal=%s deleted=%d",
      deletedMeal?.id,
      deleted,
    );

    return response.ok(res, deletedMeal);
  });

  getAllMealController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const options = {
      select:
        "_id mealName ingredientEntry allergenTags createdAt updatedAt mealCategoryId unit",
      populate: {
        path: "mealCategoryId",
        select: "name",
      },
      lean: true,
    };

    const mealData = await this.inventoryService.getTableMealData({
      filter: {},
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options,
    });

    return response.ok(res, mealData);
  });

  createMealCategoryController = catchErrors(async (req, res) => {
    const data = req.body;

    const { mealCategory, created } =
      await this.inventoryService.createMealCategory(data);
    logger.info(
      "Processed meal category creation mealCategory=%s created=%d",
      mealCategory?.id,
      created,
    );

    return response.created(res, mealCategory);
  });

  updateMealCategoryController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;

    const options = {
      new: true,
      runValidators: true,
    };

    const { updateMealCategory, updated } =
      await this.inventoryService.updateMealCategory({
        id,
        update: data,
        options,
      });
    logger.info(
      "Update Meal Category successfull mealCategory=%s updated=%d",
      updateMealCategory?.id,
      updated,
    );

    return response.ok(res, updateMealCategory);
  });

  deleteMealCategoryController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };

    const { deletedMealCategory, deleted } =
      await this.inventoryService.deleteMealCategory({
        id,
        session: undefined,
      });
    logger.info(
      "Delete Meal Category successfull mealCategory=%s deleted=%d",
      deletedMealCategory?.id,
      deleted,
    );

    return response.ok(res, deletedMealCategory);
  });

  getTabeDataMealCategoryController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const options = {
      select: "_id name description createdAt updatedAt",
      lean: true,
    };

    const mealCategory = await this.inventoryService.getTableMealCategoryData({
      filter: {},
      pageIndex,
      pageSize,
      sort: { createdAt: 1 },
      options,
    });

    return response.ok(res, mealCategory);
  });

  getAllMealCategoryOptionsController = catchErrors(async (req, res) => {
    const options = {
      select: "description name createdAt _id",
    };

    const getAllCategory =
      await this.inventoryService.getAllMealCategoryOptions({
        filter: {},
        options,
      });
    appAssert(getAllCategory, NOT_FOUND, "Failed to get all of meals.");

    return response.ok(res, getAllCategory);
  });

  assignMacrosMealPlanMeal = catchErrors(async (req, res) => {
    const data = req.body;

    const filter = {
      mealPlanId: data.mealPlanId,
      mealId: data.mealId,
    };

    const update = {
      $set: data,
    };

    const { assigned_macros, created } =
      await this.inventoryService.assignMacrosMealPlanMeal({
        filter,
        update,
      });
    logger.info(
      "Assigned macros on meal per plan macros=%s created=%d",
      assigned_macros?.id,
      created,
    );

    return response.ok(res, assigned_macros);
  });

  getItemOptionsController = catchErrors(async (req, res) => {
    const options = {
      select: "_id itemName unit createdAt",
    };

    const getItemOptions = await this.inventoryService.getItemOptions({
      filter: {},
      options,
    });
    appAssert(
      getItemOptions,
      NOT_FOUND,
      "Failed to get all of item for options.",
    );

    return response.ok(res, getItemOptions);
  });

  getItemByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, NOT_FOUND, "ID is required.");

    //TODO: add select and add db types for it
    const options = {
      lean: true,
    };

    const item = await this.inventoryService.getItemById({ id, options });
    appAssert(item, NOT_FOUND, "Failed to get item by id.");

    return response.ok(res, item);
  });

  getMealPlanMacrosByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    appAssert(id, NOT_FOUND, "ID is required.");

    const options = {
      lean: true,
    };

    const filter = {
      mealId: id,
    };

    const macros = await this.inventoryService.getMealPlanMacrosById({
      filter,
      options,
    });
    appAssert(macros, NOT_FOUND, "Failed to get macros by id.");

    return response.ok(res, macros);
  });

  updateMacrosController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const data = req.body;

    const options = {
      new: true,
      runValidators: true,
    };

    const { updateMacros, updated } = await this.inventoryService.updateMacros({
      id,
      update: data,
      options,
    });
    logger.info(
      "Update Macros successfull macros=%s updated=%d",
      updateMacros?.id,
      updated,
    );

    return response.ok(res, updateMacros);
  });

  getMacrosPerMealIdController = catchErrors(async (req, res) => {
    const { mealId } = MacrosByMealIdQuerySchema.parse(req.query);

    const options = {
      select: "_id mealPlanId mealId nutritional createdAt updatedAt",
      lean: true,
    };

    const macros = await this.inventoryService.getAllMacrosPerMealId({
      filter: { mealId },
      options,
    });

    return response.ok(res, macros);
  });

  getMealOptionsController = catchErrors(async (req, res) => {
    const { slot } = req.query as { slot?: string };
    const getMealOptions = await this.inventoryService.getMealOptions(slot);
    appAssert(
      getMealOptions,
      NOT_FOUND,
      "Failed to get all of meals for options.",
    );

    return response.ok(res, getMealOptions);
  });

  adjustStockController = catchErrors(async (req, res) => {
    const data = req.body;

    const { updatedItem, adjustmentLog } =
      await this.inventoryService.adjustStock(data);

    logger.info(
      "Stock adjustment processed item=%s type=%s quantity=%d",
      updatedItem?.id,
      adjustmentLog?.type,
      adjustmentLog?.quantity,
    );

    return response.ok(res, { updatedItem, adjustmentLog });
  });
}
