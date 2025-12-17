import { DateTime } from "luxon";
import { CREATED, OK } from "../../../constants/httpStatusCode";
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
      created
    );

    return res.status(CREATED).json(item);
  });

  updateItemController = catchErrors(async (req, res) => {
    const { id } = req.params;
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
      updated
    );

    return res.status(OK).json(updatedItem);
  });

  //TODO: Make sure that you should not delete an item that is included in a meal.
  deleteItemController = catchErrors(async (req, res) => {
    const { id } = req.params;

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
      deleted
    );

    return res.status(OK).json(deletedItem);
  });

  getAllItemController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const options = {
      select:
        "itemName unit createdAt sku itemCategory unitCost reorderLevel currentStock",
      lean: true,
    };

    const itemsData = await this.inventoryService.getTableItemData({
      filter: {},
      pageIndex,
      pageSize,
      sort: { createdAt: 1 },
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
      created
    );

    return res.status(CREATED).json(meal);
  });

  updateMealController = catchErrors(async (req, res) => {
    const { id } = req.params;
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
      updated
    );

    return res.status(OK).json(updatedMeal);
  });

  deleteMealController = catchErrors(async (req, res) => {
    const { id } = req.params;

    const options = {
      new: true,
      runValidators: true,
    };

    const { deletedMeal, deleted } = await this.inventoryService.deleteMeal({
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
      deleted
    );

    return res.status(OK).json(deletedMeal);
  });
}
