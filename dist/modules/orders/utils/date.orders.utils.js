"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkDateMondayISO = checkDateMondayISO;
exports.computeEndDateISO = computeEndDateISO;
exports.computeDeliveryDatesWithKitchen = computeDeliveryDatesWithKitchen;
exports.parseEncodedQueryDateToISO = parseEncodedQueryDateToISO;
exports.computeKitchenDate = computeKitchenDate;
const luxon_1 = require("luxon");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
/**
 * Validate that the provided ISO date string is a Monday.
 * - If `throwOnInvalid` is true, throws when not Monday.
 * - If false, returns the next Monday on-or-after the given date.
 */
function checkDateMondayISO(isoDate, throwOnInvalid = false) {
    const dt = luxon_1.DateTime.fromISO(isoDate, { zone: "Asia/Manila" });
    (0, appAssert_utils_1.default)(dt.isValid, httpStatusCode_1.BAD_REQUEST, `Invalid ISO date input: ${isoDate}`);
    // Luxon weekday: 1 = Monday, ..., 7 = Sunday
    if (dt.weekday === 1)
        return dt.toISODate();
    (0, appAssert_utils_1.default)(throwOnInvalid, httpStatusCode_1.BAD_REQUEST, `startDate must be a Monday. Got weekday ${dt.weekday}`);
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
function computeEndDateISO(startDateISO, days) {
    if (days <= 0) {
        // treat <=0 as single-day subscription on start date
        const dt = luxon_1.DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
        if (!dt.isValid)
            throw new Error("Invalid startDate ISO: " + startDateISO);
        return dt.toISODate() || startDateISO;
    }
    const start = luxon_1.DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
    if (!start.isValid)
        throw new Error("Invalid startDate ISO: " + startDateISO);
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
function computeDeliveryDatesWithKitchen(startDateISO, deliveryWindow, endDateISO) {
    const out = [];
    let cur = luxon_1.DateTime.fromISO(startDateISO, { zone: "Asia/Manila" });
    (0, appAssert_utils_1.default)(endDateISO, httpStatusCode_1.BAD_REQUEST, "End date ISO is empty");
    const endDate = luxon_1.DateTime.fromISO(endDateISO, { zone: "Asia/Manila" });
    if (!cur.isValid || !endDate.isValid)
        throw new Error("Invalid dates");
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
function parseEncodedQueryDateToISO(dateString) {
    if (!dateString)
        return null;
    // Step 1: Decode URL-encoded value
    const decoded = decodeURIComponent(dateString).replace(/\+/g, " ");
    // Step 2: Parse using Luxon
    const dt = luxon_1.DateTime.fromFormat(decoded, "LLLL dd, yyyy", {
        zone: "Asia/Manila",
    });
    // Step 3: Return ISO "YYYY-MM-DD"
    return dt.isValid ? dt.toFormat("yyyy-MM-dd") : null;
}
/**
 * Returns kitchenDate = deliveryDate - 1 day (Manila zone) as "YYYY-MM-DD"
 */
function computeKitchenDate(deliveryDateISO) {
    const dt = luxon_1.DateTime.fromISO(deliveryDateISO, { zone: "Asia/Manila" });
    if (!dt.isValid)
        throw new Error("Invalid deliveryDateISO");
    return dt.minus({ days: 1 }).toISODate();
}
