import { CREATED, OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import InventoryService from "../services/inventory.services";

export default class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  createItemController = catchErrors(async (req, res) => {
    const { item, created } = await this.inventoryService.createItem(req.body);
    logger.info(
      "Processed item creation mealPlan=%s created=%d",
      item?.id,
      created
    );

    return res.status(CREATED).json({
      success: true,
      data: item,
    });
  });

  updateItemController = catchErrors(async (req, res) => {
    const { id } = req.params;
    const data = req.body;

    const options = {
      new: true,
      runValidators: true
    }

    const { updatedItem, updated } = await this.inventoryService.updateItem({
      id,
      update: data,
      options
    });
    logger.info(
      "Update item successfull mealPlan=%s updated=%d",
      updatedItem?.id,
      updated
    );

    return res.status(OK).json({
      success: true,
      data: updatedItem,
    });
  });
}
