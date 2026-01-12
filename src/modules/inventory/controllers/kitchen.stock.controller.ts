import { BAD_REQUEST } from "@/constants/httpStatusCode";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import { parseEncodedQueryDateToISO } from "@/modules/orders/utils/date.orders.utils";
import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import { DateTime } from "luxon";

export class KitchenStockController {
  constructor(private readonly kitchenStockService: KitchenStockService) {}

  aggregateKitchenIngredientController = catchErrors(async (req, res) => {
    const { kitchenDate } = req.query;

    const kitchenDateStr = Array.isArray(kitchenDate)
      ? (kitchenDate[0] as string)
      : typeof kitchenDate === "string"
      ? kitchenDate
      : undefined;

    const kitchenDateISO = kitchenDateStr
      ? parseEncodedQueryDateToISO(kitchenDateStr) ??
        (DateTime.fromISO(kitchenDateStr, { zone: "Asia/Manila" }).isValid
          ? DateTime.fromISO(kitchenDateStr, {
              zone: "Asia/Manila",
            }).toISODate()
          : undefined)
      : undefined;

    if (!kitchenDateISO) {
      return res
        .status(BAD_REQUEST)
        .json({ message: "kitchenDate query is required" });
    }

    const aggregatedIngredients =
      await this.kitchenStockService.aggregateKitchenIngredientsService(
        kitchenDateISO
      );

    return response.ok(res, aggregatedIngredients);
  });

  duductEndOfDayKitchenStockController = catchErrors(async (req, res) => {
    const { kitchenDate } = req.query;

    const kitchenDateStr = Array.isArray(kitchenDate)
      ? (kitchenDate[0] as string)
      : typeof kitchenDate === "string"
      ? kitchenDate
      : undefined;

    const kitchenDateISO = kitchenDateStr
      ? parseEncodedQueryDateToISO(kitchenDateStr) ??
        (DateTime.fromISO(kitchenDateStr, { zone: "Asia/Manila" }).isValid
          ? DateTime.fromISO(kitchenDateStr, {
              zone: "Asia/Manila",
            }).toISODate()
          : undefined)
      : undefined;

    if (!kitchenDateISO) {
      return res
        .status(BAD_REQUEST)
        .json({ message: "kitchenDate query is required" });
    }

    const deductIngredients =
      await this.kitchenStockService.duductEndOfDayKitchenStock(kitchenDateISO);

    return response.ok(res, deductIngredients);
  });
}
