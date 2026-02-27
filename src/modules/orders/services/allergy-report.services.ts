import Order from "../models/order.model";
import { OrderStatus } from "../types/orders.types";
import { parseEncodedQueryDateToISO } from "../utils/date.orders.utils";
import { detectAllergyConflicts } from "../utils/allergy-conflict.utils";
import {
  AllergyReportEntry,
  AllergyReportMeal,
  AllergyReportParams,
} from "../types/allergy-report.types";

/**
 * Fetches orders for the given kitchen date, detects allergy conflicts
 * between each customer's allergyTags and their meal's allergenTags,
 * and returns only the customers with at least one conflict.
 *
 * Sorted by deliveryWindow (AM first) then deliveryArea alphabetically.
 */
export async function getAllergyReportData(
  params: AllergyReportParams,
): Promise<AllergyReportEntry[]> {
  const { kitchenDate, deliveryArea, deliveryWindow } = params;

  // Build the query filter
  const query: Record<string, unknown> = {
    orderStatus: {
      $nin: [
        OrderStatus.Cancelled,
        OrderStatus.PickedUp,
        OrderStatus.Delivered,
      ],
    },
  };

  const parsedDate = parseEncodedQueryDateToISO(kitchenDate);
  if (parsedDate) {
    query.kitchenDate = parsedDate;
  }

  if (deliveryArea) {
    query.deliveryArea = deliveryArea;
  }

  if (deliveryWindow) {
    query.deliveryWindow = deliveryWindow;
  }

  // Fetch orders with userId (for allergyTags) and saleTransactionId (for customerName)
  const orders = await Order.find(query)
    .populate({
      path: "userId",
      select: "healthProfile",
    })
    .populate({
      path: "saleTransactionId",
      select: "customerName",
    })
    .select(
      "userId saleTransactionId mealPlanName meals deliveryWindow deliveryArea customerNotes",
    )
    .sort({ deliveryWindow: 1, deliveryArea: 1 })
    .lean();

  const entries: AllergyReportEntry[] = [];

  for (const order of orders) {
    const user = order.userId as unknown as Record<string, unknown> | null;
    const healthProfile = user?.healthProfile as
      | Record<string, unknown>
      | undefined;
    const allergyTags = (healthProfile?.allergyTags as string[]) ?? [];
    const exclusionNotes = (healthProfile?.exclusionNotes as string) ?? "";

    // Skip customers with no allergy tags
    if (!allergyTags.length) continue;

    // Detect conflicts
    const conflicts = detectAllergyConflicts(
      allergyTags,
      order.meals as never[],
    );

    // Skip orders with no conflicts
    if (!conflicts.length) continue;

    const saleTransaction = order.saleTransactionId as unknown as Record<
      string,
      unknown
    > | null;
    const customerName =
      (saleTransaction?.customerName as string) ?? "Unknown Customer";

    const meals: AllergyReportMeal[] = conflicts.map((c) => ({
      slot: c.slot,
      mealName: c.mealName,
      allergenConflicts: c.matchedAllergens,
    }));

    entries.push({
      customerName,
      mealPlanName: order.mealPlanName,
      deliveryWindow: order.deliveryWindow ?? "",
      deliveryArea: order.deliveryArea ?? "",
      customerNotes: order.customerNotes ?? "",
      exclusionNotes,
      meals,
    });
  }

  return entries;
}
