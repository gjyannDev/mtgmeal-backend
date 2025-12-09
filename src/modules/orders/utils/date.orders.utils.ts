import { DateTime } from "luxon";
import { BAD_REQUEST } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import { DeliveryWithKitchen } from "../types/orders.types";
/**
 * Validate that the provided ISO date string is a Monday.
 * - If `throwOnInvalid` is true, throws when not Monday.
 * - If false, returns the next Monday on-or-after the given date.
 */
export function checkDateMondayISO(
  isoDate: string,
  throwOnInvalid = false
): string {
  const dt = DateTime.fromISO(isoDate, { zone: "Asia/Manila" });
  appAssert(dt.isValid, BAD_REQUEST, `Invalid ISO date input: ${isoDate}`);

  // Luxon weekday: 1 = Monday, ..., 7 = Sunday
  if (dt.weekday === 1) return dt.toISODate();
  appAssert(
    throwOnInvalid,
    BAD_REQUEST,
    `startDate must be a Monday. Got weekday ${dt.weekday}`
  );

  // return the next Monday (including same day if already Monday)
  const daysToAdd = (8 - dt.weekday) % 7;
  return dt.plus({ days: daysToAdd }).toISODate();
}

/**
 * Compute end date (ISO YYYY-MM-DD) for a subscription that:
 * - Starts on `startDateISO` (inclusive)
 * - Has `days` occurrences (business days only, Mon-Fri)
 * - Uses Asia/Manila timezone
 *
 * Business rule: startDate is expected to be Monday. Function will
 * optionally correct to next Monday (see usage).
 */
export function computeEndDateISO(startDateISO: string, days: number): string {
  if (days <= 0) {
    // treat <=0 as single-day subscription on start date
    const dt = DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
    if (!dt.isValid) throw new Error("Invalid startDate ISO: " + startDateISO);
    return dt.toISODate() || startDateISO;
  }

  const start = DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
  if (!start.isValid) throw new Error("Invalid startDate ISO: " + startDateISO);

  // We'll count `days` business days inclusive of start.
  // A fast calculation:
  // - If start is not Monday, formula still works but we guard because rule says start is Monday.
  // Approach:
  // 1) daysToCover = days - 1 (because start counts as day 1)
  // 2) fullWeeks = Math.floor(daysToCover / 5)
  // 3) remainder = daysToCover % 5
  // 4) candidate = start + fullWeeks*7 + remainder
  // 5) if (start.weekday + remainder) > 5 then add 2 (skips a weekend)
  const daysToCover = days - 1;
  const fullWeeks = Math.floor(daysToCover / 5);
  const remainder = daysToCover % 5;

  let addDays = fullWeeks * 7 + remainder;

  // If the weekday + remainder goes into weekend, add 2 days
  // weekday: 1..7 (Mon..Sun)
  const weekday = start.weekday;
  if (weekday + remainder > 5) {
    addDays += 2;
  }

  const end = start.plus({ days: addDays });
  return end.toISODate(); // YYYY-MM-DD
}

/**
 * Return an array of ISO dates (YYYY-MM-DD) representing each business day
 * starting from `startDateISO` (inclusive) for `days` total business occurrences.
 * Useful to generate orders/delivery schedule.
 */
export function computeDeliveryDatesWithKitchen(
  startDateISO: string,
  deliveryWindow: string,
  endDateISO?: string
): DeliveryWithKitchen[] {
  const out: DeliveryWithKitchen[] = [];
  let cur = DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
  appAssert(endDateISO, BAD_REQUEST, "End date ISO is empty");

  const endDate = DateTime.fromISO(endDateISO, { zone: "Asia/Manila" });

  if (!cur.isValid || !endDate.isValid) throw new Error("Invalid dates");

  const windowNorm = (deliveryWindow ?? "").toUpperCase();

  while (cur <= endDate) {
    // Only consider weekdays (Mon-Fri) as scheduled delivery days
    if (cur.weekday <= 5) {
      // Default: scheduled delivery date (customer-facing)
      let deliveryDate = cur.toISODate();

      // kitchen date is ALWAYS deliveryDate - 1 day
      let kitchenDay = cur.minus({ days: 1 });

      // If kitchenDay falls on SATURDAY (6), shift again to Friday
      if (kitchenDay.weekday === 6) {
        kitchenDay = kitchenDay.minus({ days: 1 });
      }
      // Sunday is allowed as kitchenDay (weekday === 7)

      // If PM delivery, make deliveryDate same as kitchenDate
      if (windowNorm === "PM") {
        deliveryDate = kitchenDay.toISODate();
      }

      out.push({
        deliveryDate,
        kitchenDate: kitchenDay.toISODate(),
      });
    }

    cur = cur.plus({ days: 1 });
  }

  return out;
}


export function parseEncodedQueryDateToISO(dateString: string): string | null {
  if (!dateString) return null;

  // Step 1: Decode URL-encoded value
  const decoded = decodeURIComponent(dateString).replace(/\+/g, " ");

  // Step 2: Parse using Luxon
  const dt = DateTime.fromFormat(decoded, "LLLL dd, yyyy", {
    zone: "Asia/Manila",
  });

  // Step 3: Return ISO "YYYY-MM-DD"
  return dt.isValid ? dt.toFormat("yyyy-MM-dd") : null;
}

/**
 * Returns kitchenDate = deliveryDate - 1 day (Manila zone) as "YYYY-MM-DD"
 */
export function computeKitchenDate(deliveryDateISO: string): string {
  const dt = DateTime.fromISO(deliveryDateISO, { zone: "Asia/Manila" });
  if (!dt.isValid) throw new Error("Invalid deliveryDateISO");
  return dt.minus({ days: 1 }).toISODate();
}
