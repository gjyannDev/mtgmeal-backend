"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllergyReportData = getAllergyReportData;
const order_model_1 = __importDefault(require("../models/order.model"));
const orders_types_1 = require("../types/orders.types");
const date_orders_utils_1 = require("../utils/date.orders.utils");
const allergy_conflict_utils_1 = require("../utils/allergy-conflict.utils");
/**
 * Fetches orders for the given kitchen date, detects allergy conflicts
 * between each customer's allergyTags and their meal's allergenTags,
 * and returns only the customers with at least one conflict.
 *
 * Sorted by deliveryWindow (AM first) then deliveryArea alphabetically.
 */
async function getAllergyReportData(params) {
    const { kitchenDate, deliveryArea, deliveryWindow } = params;
    // Build the query filter
    const query = {
        orderStatus: {
            $nin: [
                orders_types_1.OrderStatus.Cancelled,
                orders_types_1.OrderStatus.PickedUp,
                orders_types_1.OrderStatus.Delivered,
            ],
        },
    };
    const parsedDate = (0, date_orders_utils_1.parseEncodedQueryDateToISO)(kitchenDate);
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
    const orders = await order_model_1.default.find(query)
        .populate({
        path: "userId",
        select: "healthProfile",
    })
        .populate({
        path: "saleTransactionId",
        select: "customerName",
    })
        .select("userId saleTransactionId mealPlanName meals deliveryWindow deliveryArea customerNotes")
        .sort({ deliveryWindow: 1, deliveryArea: 1 })
        .lean();
    const entries = [];
    for (const order of orders) {
        const user = order.userId;
        const healthProfile = user?.healthProfile;
        const allergyTags = healthProfile?.allergyTags ?? [];
        const exclusionNotes = healthProfile?.exclusionNotes ?? "";
        // Skip customers with no allergy tags
        if (!allergyTags.length)
            continue;
        // Detect conflicts
        const conflicts = (0, allergy_conflict_utils_1.detectAllergyConflicts)(allergyTags, order.meals);
        // Skip orders with no conflicts
        if (!conflicts.length)
            continue;
        const saleTransaction = order.saleTransactionId;
        const customerName = saleTransaction?.customerName ?? "Unknown Customer";
        const meals = conflicts.map((c) => ({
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
