import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import {
  AggregateIngredientParams,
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
  normalizeUnit,
  toBaseUnit,
  unitMultiplier,
} from "@/modules/inventory/utils/inventory.utils";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { IOrderDocument } from "@/modules/orders/types/orders.types";
import BaseService from "@/shared/BaseService";
import appAssert from "@/utils/appAssert.utils";
import { DateTime } from "luxon";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";

export default class KitchenStockService {
  private readonly kitchenStockCrud: BaseService<IInventoryDeductionRunDocument>;
  private readonly itemCrud: BaseService<IItemsDocument>;
  private readonly orderCrud: BaseService<IOrderDocument>;
  private readonly inventoryDeductionCrud: BaseService<IInventoryDeductionRunDocument>;

  constructor(
    private readonly kitchenStockRepository: KitchenStockRepository,
    private readonly itemRepository: ItemRepository,
    private readonly orderRepository: OrderRepository,
    private readonly inventoryDeductionRepository: InventoryDeductionRepository,
    private readonly notificationHandler?: NotificationHandler,
  ) {
    this.kitchenStockCrud = new BaseService<IInventoryDeductionRunDocument>(
      kitchenStockRepository,
    );
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
    this.inventoryDeductionCrud =
      new BaseService<IInventoryDeductionRunDocument>(
        inventoryDeductionRepository,
      );
  }

  aggregateKitchenIngredientsService = async ({
    kitchenDateISO,
    deliveryArea,
    deliveryWindow,
    customerNotes,
  }: AggregateIngredientParams) => {
    const aggregatedIng =
      await this.orderRepository.aggregateKitchenIngredientsByDate({
        kitchenDateISO,
        deliveryArea,
        deliveryWindow,
        customerNotes,
      });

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
        itemUnit,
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
      `Missing Items for ingredientIds: ${missing.join(", ")}`,
    );

    return Array.from(totalsByIngredient.values());
  };

  duductEndOfDayKitchenStock = async (kitchenDateISO: string) => {
    const kitchenDate =
      kitchenDateISO ?? DateTime.now().setZone("Asia/Manila").toISODate();
    appAssert(kitchenDate, NOT_FOUND, "Kitchen Date Not Found.");

    // check if already processed
    const isInventoryDeductExist = await this.inventoryDeductionCrud.findOne({
      filter: { kitchenDate },
    });

    if (isInventoryDeductExist?.status === DeductionRunStatus.Completed)
      return { skipped: true, reason: "already_completed", kitchenDate };

    if (isInventoryDeductExist?.status === DeductionRunStatus.Processing)
      return { skipped: true, reason: "already_processing", kitchenDate };

    // mark deduction as processing
    const runDeductProcess = await this.inventoryDeductionCrud.findOrCreate({
      filter: { kitchenDate },
      update: {
        $set: { status: DeductionRunStatus.Processing, lastError: null },
        $inc: { attemptCount: 1 },
      },
    });

    try {
      // get aggregated ingredients
      const ingredientsToDeduct = await this.aggregateKitchenIngredientsService(
        {
          kitchenDateISO: kitchenDateISO,
        },
      );

      // fetch current stock (outside transaction for pre-validation)
      const ingredientIds = ingredientsToDeduct.map((ing) => ing.ingredientId);
      const items = await this.itemCrud.findAllDataInCollection({
        filter: { _id: { $in: ingredientIds } },
        options: {
          select: { currentStock: 1, unit: 1, itemName: 1 },
          lean: true,
        },
      });

      const itemById = new Map<string, any>();
      for (const it of items) itemById.set(String(it._id), it);

      const shortages: string[] = [];

      // check shortages and prepare updates
      const updates = ingredientsToDeduct.map((ing) => {
        const it = itemById.get(String(ing.ingredientId));
        appAssert(it, NOT_FOUND, `Item not found: ${ing.ingredientId}`);

        // convert to base units for calculation
        const currentBase = toBaseUnit(Number(it.currentStock), it.unit);
        const requiredBase = toBaseUnit(Number(ing.requiredQuantity), ing.unit);
        const nextBase = currentBase - requiredBase;

        if (nextBase < 0) {
          const currentDisplay = Number(
            (currentBase / unitMultiplier(it.unit)).toFixed(2),
          );
          const requiredDisplay = Number(
            (requiredBase / unitMultiplier(ing.unit)).toFixed(2),
          );
          shortages.push(
            `${it.itemName} (${currentDisplay} ${it.unit} < ${requiredDisplay} ${ing.unit})`,
          );
        }

        // compute new stock (rounded to 2 decimals using normal rounding)
        const nextStock = Number(
          (nextBase / unitMultiplier(it.unit)).toFixed(2),
        );

        return {
          updateOne: {
            filter: { _id: ing.ingredientId },
            update: { $set: { currentStock: nextStock } },
          },
        };
      });

      // if there are shortages, mark as failed and return without deducting
      if (shortages.length) {
        const errorMessage = `Insufficient stock: ${shortages.join(" | ")}`;

        await this.inventoryDeductionCrud.updateOne({
          filter: { _id: runDeductProcess.id },
          update: {
            $set: {
              status: DeductionRunStatus.Failed,
              lastError: errorMessage,
              processedAt: new Date(),
              meta: {
                ingredientLines: ingredientsToDeduct.length,
                shortages,
              },
            },
          },
        });

        await this.notificationHandler?.createStockDeductionNotification({
          kitchenDate,
          status: "failed",
          shortages,
        });

        return {
          skipped: true,
          reason: "insufficient_stock",
          kitchenDate,
          message: errorMessage,
          shortages,
        };
      }

      // all stock is sufficient - proceed with deduction in a transaction
      const transactionResult = await this.itemCrud.withTransaction(
        async (session) => {
          // apply deductions
          await this.itemCrud.bulkWrite({
            operations: updates,
            options: { session: session as any },
          });

          // mark deduction as completed
          await this.inventoryDeductionCrud.updateOne({
            filter: { _id: runDeductProcess.id },
            update: {
              $set: {
                status: DeductionRunStatus.Completed,
                processedAt: new Date(),
                meta: { ingredientLines: ingredientsToDeduct.length },
              },
            },
            options: { session },
          });

          return { deducted: ingredientsToDeduct.length };
        },
      );

      await this.notificationHandler?.createStockDeductionNotification({
        kitchenDate,
        status: "completed",
        ingredientsDeducted: transactionResult.deducted,
      });

      return {
        skipped: false,
        kitchenDate,
        deducted: transactionResult.deducted,
      };
    } catch (error: any) {
      // Any unexpected error (aggregation failure, transaction failure, etc.)
      // must reset the status from Processing → Failed so the next cron run
      // isn't permanently blocked by the "already_processing" guard.
      const errorMessage =
        error?.message ?? "Unexpected error during deduction";

      await this.inventoryDeductionCrud.updateOne({
        filter: { _id: runDeductProcess.id },
        update: {
          $set: {
            status: DeductionRunStatus.Failed,
            lastError: errorMessage,
            processedAt: new Date(),
          },
        },
      });

      await this.notificationHandler?.createStockDeductionNotification({
        kitchenDate,
        status: "failed",
        shortages: [errorMessage],
      });

      throw error;
    }
  };
}
