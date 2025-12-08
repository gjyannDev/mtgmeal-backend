import { DateTime } from "luxon";
import { BAD_REQUEST } from "../constants/httpStatusCode";
import { DeliveryWindow } from "../modules/orders/types/orders.types";
import appAssert from "./appAssert.utils";

export const fiveMinutesAgo = () => new Date(Date.now() - 5 * 60 * 1000);

export const fifteenMinutesFromNow = () =>
  new Date(Date.now() + 15 * 60 * 1000);

export const oneHourFromNow = () => new Date(Date.now() + 60 * 60 * 1000);

export const oneYearFromNow = () =>
  new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

export const thirtyDaysFromNow = () =>
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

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
export function computeDeliveryDates(
  startDateISO: string,
  deliveryWindow: string,
  endDateISO?: string,
): string[] {
  const dates: string[] = [];
  let cur = DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
  appAssert(endDateISO, BAD_REQUEST, "End date ISO is empty")
  
  const endDate = DateTime.fromISO(endDateISO, { zone: "Asia/Manila" });

  if (!cur.isValid || !endDate.isValid) throw new Error("Invalid dates");

  while (cur <= endDate) {
    // Only consider weekdays for delivery
    if (cur.weekday <= 5) {
      let kitchenDay = cur;

      if (deliveryWindow === "PM") {
        kitchenDay = cur.minus({ days: 1 });

        // Saturday is not allowed
        if (kitchenDay.weekday === 6) {
          kitchenDay = kitchenDay.minus({ days: 1 });
        }
        // Sunday is allowed
      }

      dates.push(kitchenDay.toISODate());
    }

    cur = cur.plus({ days: 1 });
  }

  return dates;
}
