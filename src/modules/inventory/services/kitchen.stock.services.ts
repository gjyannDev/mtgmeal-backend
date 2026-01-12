import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import {
  IItemsDocument,
  UnitEnum,
} from "@/modules/inventory/types/inventory.types";
import {
  AggregatedIngredient,
  DeductionRunStatus,
  IInventoryDeductionRunDocument,
} from "@/modules/inventory/types/kitchen.stock.types";
import {
  convertQuantityStrict,
  fromBaseUnit,
  normalizeUnit,
  toBaseUnit,
} from "@/modules/inventory/utils/inventory.utils";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { IOrderDocument } from "@/modules/orders/types/orders.types";
import BaseService from "@/shared/BaseService";
import appAssert from "@/utils/appAssert.utils";
import { DateTime } from "luxon";

export default class KitchenStockService {
  private readonly kitchenStockCrud: BaseService<IInventoryDeductionRunDocument>;
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly orderCrud: BaseService<IOrderDocument>;
  private readonly inventoryDeductionCrud: BaseService<IInventoryDeductionRunDocument>;

  constructor(
    private readonly kitchenStockRepository: KitchenStockRepository,
    private readonly itemRepository: ItemRepository,
    private readonly orderRepository: OrderRepository,
    private readonly inventoryDeductionRepository: InventoryDeductionRepository
  ) {
    this.kitchenStockCrud = new BaseService<IInventoryDeductionRunDocument>(
      kitchenStockRepository
    );
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
    this.inventoryDeductionCrud =
      new BaseService<IInventoryDeductionRunDocument>(
        inventoryDeductionRepository
      );
  }

  aggregateKitchenIngredientsService = async (KitchenDateISO: string) => {
    const aggregatedIng =
      await this.orderRepository.aggregateKitchenIngredientsByDate(
        KitchenDateISO
      );

    const ingredientIds = aggregatedIng.map((ing: any) => ing._id.ingredientId);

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
    }

    appAssert(
      !missing.length,
      NOT_FOUND,
      `Missing Items for ingredientIds: ${missing.join(", ")}`
    );

    return Array.from(totalsByIngredient.values());
  };

  duductEndOfDayKitchenStock = async (kitchenDateISO: string) => {
    return this.itemCrud.withTransaction(
      async (session, registerPostCommit) => {
        const kitchenDate =
          kitchenDateISO ?? DateTime.now().setZone("Asia/Manila").toISODate();
        appAssert(kitchenDate, NOT_FOUND, "Kitchen Date Not Found.");

        const isInventoryDeductExist =
          await this.inventoryDeductionCrud.findOne({
            filter: { kitchenDate },
          });

        if (isInventoryDeductExist?.status === DeductionRunStatus.Completed) {
          return { skipped: true, reason: "already_completed", kitchenDate };
        }

        if (isInventoryDeductExist?.status === DeductionRunStatus.Processing) {
          return { skipped: true, reason: "already_processing", kitchenDate };
        }

        const runDeductProcess = await this.inventoryDeductionCrud.findOrCreate(
          {
            filter: { kitchenDate },
            update: {
              $set: {
                status: DeductionRunStatus.Processing,
                lastError: null,
              },
              $inc: {
                attemptCount: 1,
              },
            },
          }
        );

        const ingredientsToDeduct =
          await this.aggregateKitchenIngredientsService(kitchenDate);

        const ingredientIds = ingredientsToDeduct.map(
          (ing) => ing.ingredientId
        );

        const items = await this.itemCrud.findAllDataInCollection({
          filter: {
            _id: { $in: ingredientIds },
          },
          options: {
            select: { currentStock: 1, unit: 1, itemName: 1 },
            session,
            lean: true,
          },
        });

        const itemById = new Map<string, any>();
        const shortages: string[] = [];

        for (const it of items as any[]) itemById.set(String(it._id), it);

        for (const t of ingredientsToDeduct) {
          const it = itemById.get(String(t.ingredientId));

          appAssert(
            it,
            NOT_FOUND,
            `Item not found during deduction: ${t.ingredientId}`
          );

          const currentStockBase = toBaseUnit(Number(it.currentStock), it.unit);
          const requiredBase = toBaseUnit(Number(t.requiredQuantity), t.unit);

          const next = currentStockBase - requiredBase;

          if (next < 0) {
            const currentDisplay = fromBaseUnit(currentStockBase, it.unit);
            const requiredDisplay = fromBaseUnit(requiredBase, t.unit);

            shortages.push(
              `${it.itemName} (${currentDisplay} ${it.unit} < ${requiredDisplay} ${t.unit})`
            );
          }
        }

        appAssert(
          !shortages.length,
          BAD_REQUEST,
          `Insufficient stock: ${shortages.join(" | ")}`
        );

        await this.itemCrud.bulkWrite({
          operations: ingredientsToDeduct.map((ing) => ({
            updateOne: {
              filter: { _id: ing.ingredientId },
              update: {
                // currentStock is stored in the item's own unit
                // so we decrement by the exact requiredQuantity in that unit
                $inc: {
                  currentStock: -ing.requiredQuantity,
                },
              },
            },
            options: {
              session,
            },
          })),
        });

        await this.inventoryDeductionCrud.updateOne({
          filter: { _id: runDeductProcess.id },
          update: {
            $set: {
              status: DeductionRunStatus.Completed,
              processedAt: new Date(),
              meta: {
                ingredientLines: ingredientsToDeduct.length,
                totalDeducted: ingredientsToDeduct.reduce(
                  (sum, ing) =>
                    sum + toBaseUnit(ing.requiredQuantity, ing.unit),
                  0
                ),
              },
            },
          },
          options: { session },
        });

        return {
          skipped: false,
          kitchenDate,
          deducted: ingredientsToDeduct.length,
        };
      }
    );
  };
}
