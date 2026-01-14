import { DateTime } from "luxon";
import BaseService from "@/shared/BaseService";
import { IOrderDocument } from "@/modules/orders/types/orders.types";
import {
  IItemsDocument,
  TwoWeekForecastParams,
  TwoWeekForecastResult,
  NotificationPriority,
} from "../types/inventory.types";
import OrderRepository from "@/modules/orders/repository/order.repository";
import ItemRepository from "../repository/item.repository";
import { convertQuantityStrict, normalizeUnit } from "../utils/inventory.utils";
import appAssert from "@/utils/appAssert.utils";
import { NOT_FOUND } from "@/constants/httpStatusCode";

/**
 * Two-Week Forecast Service
 *
 * Purpose: Calculate future ingredient demand based on scheduled orders
 *
 * Key Logic:
 * 1. Query all scheduled orders for next 14 days
 * 2. Extract ingredients from order meals
 * 3. Aggregate quantities by ingredient
 * 4. Compare with current stock
 * 5. Determine if reordering needed
 *
 * This gives "forward-looking" intelligence vs traditional "backward-looking" analytics
 */
export default class TwoWeekForecastService {
  private readonly orderCrud: BaseService<IOrderDocument>;
  private readonly itemCrud: BaseService<IItemsDocument>;

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly itemRepository: ItemRepository
  ) {
    this.orderCrud = new BaseService<IOrderDocument>(orderRepository);
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
  }

  /**
   * Calculate two-week forecast for a specific item
   *
   * @param itemId - The inventory item to forecast
   * @param params - Optional parameters (date range, safety buffer %)
   * @returns Forecast result with reorder recommendation
   */
  async calculateItemForecast(
    itemId: string,
    params: TwoWeekForecastParams = {}
  ): Promise<TwoWeekForecastResult> {
    const {
      startDate = DateTime.now().setZone("Asia/Manila").toISODate(),
      forecastDays = 14, //This need to be changes will based on deliverydate
      safetyBufferPercent = 20, // 20% safety buffer by default
    } = params;

    // Step 1: Get item details
    const item = await this.itemCrud.findById({ id: itemId });

    appAssert(item, NOT_FOUND, `Item not found: ${itemId}`);

    // Step 2: Calculate date range for forecast
    const start = DateTime.fromISO(startDate!);
    const end = start.plus({ days: forecastDays });

    // Step 3: Get all scheduled orders in this date range
    const orders = await this.orderCrud.findAllDataInCollection({
      filter: {
        deliveryDate: {
          $gte: start.toISODate(),
          $lte: end.toISODate(),
        },
        orderStatus: "scheduled", // Only count orders that will be fulfilled
      } as any,
      options: { lean: true } as any,
    });

    // Step 4: Aggregate ingredient quantities from orders
    let totalDemand = 0;
    let ordersAffected = 0;

    for (const order of orders) {
      // Each order has meals, each meal has ingredients
      for (const meal of order.meals || []) {
        const ingredients = meal.snapshot?.ingredients || [];

        // Find this specific ingredient in the meal
        for (const ingredient of ingredients) {
          const ingIdStr = String(ingredient.ingredientId);
          const itemIdStr = String(item._id);

          if (ingIdStr === itemIdStr) {
            // Found our ingredient! Add to total demand
            // Convert to item's unit if needed
            const normalizedUnit = normalizeUnit(ingredient.unit);
            const convertedQty = convertQuantityStrict(
              ingredient.quantity,
              normalizedUnit,
              item.unit
            );

            totalDemand += convertedQty;
            ordersAffected++;
          }
        }
      }
    }

    // Step 5: Calculate safety buffer and total needed
    const safetyBuffer = (totalDemand * safetyBufferPercent) / 100;
    const totalNeeded = totalDemand + safetyBuffer;
    const shortage = totalNeeded - item.currentStock;

    // Step 6: Calculate recommended order quantity
    // If short, order the shortage + some extra
    // If sufficient, no need to order
    const recommendedOrder =
      shortage > 0
        ? Math.ceil(shortage + totalDemand * 0.1) // Add 10% extra cushion
        : 0;

    // Step 7: Estimate days until stockout
    // Based on average daily usage from forecast period
    const averageDailyUsage = totalDemand / forecastDays;
    const daysUntilStockout =
      averageDailyUsage > 0
        ? Math.floor(item.currentStock / averageDailyUsage)
        : 999; // Essentially infinite if not being used

    // Step 8: Determine priority level
    let priority: NotificationPriority;
    if (daysUntilStockout <= 2) {
      priority = NotificationPriority.Critical; // Stock runs out in 2 days or less
    } else if (shortage > 0) {
      priority = NotificationPriority.High; // Won't cover two weeks
    } else if (shortage > -(safetyBuffer / 2)) {
      priority = NotificationPriority.Medium; // Barely covers two weeks
    } else {
      priority = NotificationPriority.Good; // Sufficient stock
    }

    // Step 9: Return comprehensive forecast result
    return {
      itemId: item._id,
      itemName: item.itemName,
      unit: item.unit,
      currentStock: item.currentStock,
      twoWeekDemand: Number(totalDemand.toFixed(2)),
      ordersAffected,
      safetyBuffer: Number(safetyBuffer.toFixed(2)),
      totalNeeded: Number(totalNeeded.toFixed(2)),
      shortage: Number(shortage.toFixed(2)),
      recommendedOrder,
      priority,
      daysUntilStockout,
      needsReorder: shortage > 0,
    };
  }

  /**
   * Calculate forecast for all active items
   *
   * @param params - Optional parameters for all items
   * @returns Array of forecast results for all items
   */
  async calculateAllItemsForecasts(
    params: TwoWeekForecastParams = {}
  ): Promise<TwoWeekForecastResult[]> {
    // Get all active (non-deleted) items
    const items = await this.itemCrud.findAllDataInCollection({
      filter: { isDeleted: false } as any,
      options: { lean: true } as any,
    });

    // Calculate forecast for each item
    const forecasts: TwoWeekForecastResult[] = [];

    for (const item of items) {
      try {
        const forecast = await this.calculateItemForecast(
          String(item._id),
          params
        );
        forecasts.push(forecast);
      } catch (error) {
        console.error(
          `Failed to calculate forecast for ${item.itemName}:`,
          error
        );
        // Continue with other items even if one fails
      }
    }

    console.log("FORECASTS: ", forecasts);

    return forecasts;
  }

  /**
   * Get only items that need reordering
   * Convenience method for dashboard/alerts
   */
  async getItemsNeedingReorder(
    params: TwoWeekForecastParams = {}
  ): Promise<TwoWeekForecastResult[]> {
    const allForecasts = await this.calculateAllItemsForecasts(params);

    // Filter to only items that need reordering
    return allForecasts.filter((forecast) => forecast.needsReorder);
  }
}
