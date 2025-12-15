import { CREATED } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { logger } from "../../../utils/logs.utils";
import InventoryService from "../services/inventory.services";

export default class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  createItemController = catchErrors(async (req, res) => {
    const { item, created } = await this.inventoryService.createItem(req.body);
    logger.info(
      "Processed meal plan category creation mealPlan=%s created=%d",
      item?.id,
      created
    );

    return res.status(CREATED).json({
      success: true,
      data: item,
    });
  });
}
