import { NOT_FOUND } from "@/constants/httpStatusCode";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import appAssert from "@/utils/appAssert.utils";
import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";

export class KitchenStockController {
  constructor(private readonly kitchenStockService: KitchenStockService) {}

  aggregateKitchenIngredientController = catchErrors(async (req, res) => {
    const { kitchenDate } = req.query;
    const kitchenDateISO = kitchenDate as string;

    appAssert(kitchenDateISO, NOT_FOUND, "Missing Kitchen Date.");

    const aggregatedIngredients =
      await this.kitchenStockService.aggregateKitchenIngredientsService({
        kitchenDateISO,
      });

    return response.ok(res, aggregatedIngredients);
  });

  duductEndOfDayKitchenStockController = catchErrors(async (req, res) => {
    const { kitchenDate } = req.query;
    const kitchenDateISO = kitchenDate as string;

    appAssert(kitchenDateISO, NOT_FOUND, "Missing Kitchen Date.");

    const deductIngredients =
      await this.kitchenStockService.duductEndOfDayKitchenStock(kitchenDateISO);

    return response.ok(res, deductIngredients);
  });

  // getAggregatedIngredientsTableDataController = catchErrors(
  //   async (req, res) => {
  //     const { kitchenDate, deliveryArea, deliveryWindow, pageIndex, pageSize } =
  //       req.query;

  //     const query: Record<string, any> = {};

  //   }
  // );
}
