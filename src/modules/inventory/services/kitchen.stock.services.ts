import { NOT_FOUND } from "@/constants/httpStatusCode";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import {
  IItemsDocument,
  UnitEnum,
} from "@/modules/inventory/types/inventory.types";
import {
  AggregatedIngredient,
  IInventoryDeductionRunDocument,
} from "@/modules/inventory/types/kitchen.stock.types";
import {
  convertQuantityStrict,
  normalizeUnit,
} from "@/modules/inventory/utils/inventory.utils";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { IOrderDocument } from "@/modules/orders/types/orders.types";
import BaseService from "@/shared/BaseService";
import appAssert from "@/utils/appAssert.utils";

export default class KitchenStockService {
  private readonly kitchenStockCrud: BaseService<IInventoryDeductionRunDocument>;
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly orderCrud: BaseService<IOrderDocument>;

  constructor(
    private readonly kitchenStockRepository: KitchenStockRepository,
    private readonly itemRepository: ItemRepository,
    private readonly orderRepository: OrderRepository
  ) {
    this.kitchenStockCrud = new BaseService<IInventoryDeductionRunDocument>(
      kitchenStockRepository
    );
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
  }

  aggregateKitchenIngredientsService = async (KitchenDateISO: string) => {
    const aggregatedIng =
      await this.orderRepository.aggregateKitchenIngredientsByDate(
        KitchenDateISO
      );

    console.log("aggregatedIng: ", aggregatedIng)

    const ingredientIds = aggregatedIng.map((ing: any) => ing._id.ingredientId);

    console.log(ingredientIds);

    const items = await this.itemCrud.findAllDataInCollection({
      filter: {
        _id: { $in: ingredientIds },
      },
      options: {
        lean: true,
        select: {
          unit: 1,
        },
      },
    });

    console.log(items);

    const itemUnitById = new Map<string, UnitEnum>();
    const missing: string[] = [];
    const totalsByIngredient = new Map<string, AggregatedIngredient>();

    for (const item of items) {
      itemUnitById.set(String(item._id), item.unit);
    }

    for (const ingredient of aggregatedIng) {
      const ingredientId = ingredient._id.ingredientId;
      const idStr = String(ingredientId);
      const itemUnit = itemUnitById.get(idStr);

      if (!itemUnit) {
        missing.push(idStr);
        continue;
      }

      console.log(itemUnit);

      const fromUnit = normalizeUnit(ingredient._id.unit);
      const converted = convertQuantityStrict(
        Number(ingredient.totalQty),
        fromUnit,
        itemUnit
      );

      const previous = totalsByIngredient.get(idStr);

      if (!previous) {
        totalsByIngredient.set(idStr, {
          ingredientId,
          ingredientName: ingredient.ingredientName,
          requiredQuantity: converted,
          unit: itemUnit,
        });
      } else {
        previous.requiredQuantity += converted;
      }

      appAssert(
        missing.length,
        NOT_FOUND,
        `Missing Items for ingredientIds: ${missing.join(", ")}`
      );

      return Array.from(totalsByIngredient.values());
    }
  };
}
