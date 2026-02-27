"use strict";
/**
 * Aggregation Debug Script
 * ─────────────────────────────────────────────────────────────
 * Visually shows what the kitchen ingredient aggregation returns
 * so you can verify the fixes are working correctly.
 *
 * Usage:
 *   npx cross-env NODE_ENV=development ts-node-dev -r tsconfig-paths/register --files src/debug/aggregation.debug.ts <YYYY-MM-DD> [deliveryArea] [deliveryWindow] [customerNotes]
 *
 * Example:
 *   npx cross-env NODE_ENV=development ts-node-dev -r tsconfig-paths/register --files src/debug/aggregation.debug.ts 2026-02-28
 *   npx cross-env NODE_ENV=development ts-node-dev -r tsconfig-paths/register --files src/debug/aggregation.debug.ts 2026-02-28 "Metro Manila" "AM" with_notes
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("../config/env-loader.js");
const db_connection_1 = __importDefault(require("../config/db.connection"));
const mongoose_1 = __importDefault(require("mongoose"));
const order_model_1 = __importDefault(require("../modules/orders/models/order.model"));
const orders_types_1 = require("../modules/orders/types/orders.types");
const utils_1 = require("../utils/utils");
const order_repository_1 = __importDefault(require("../modules/orders/repository/order.repository"));
const item_repository_1 = __importDefault(require("../modules/inventory/repository/item.repository"));
const kitchen_stock_repository_1 = __importDefault(require("../modules/inventory/repository/kitchen.stock.repository"));
const inventory_deduction_repository_1 = __importDefault(require("../modules/inventory/repository/inventory.deduction.repository"));
const kitchen_stock_services_1 = __importDefault(require("../modules/inventory/services/kitchen.stock.services"));
// ─── helpers ────────────────────────────────────────────────
const hr = (char = "─", len = 80) => char.repeat(len);
const pad = (s, n) => s.slice(0, n).padEnd(n);
const rpad = (s, n) => s.slice(0, n).padStart(n);
async function runDebug() {
    const [, , kitchenDateArg, deliveryArea, deliveryWindow, customerNotes] = process.argv;
    if (!kitchenDateArg) {
        console.error("\n❌  Please supply a kitchen date: src/debug/aggregation.debug.ts YYYY-MM-DD\n");
        process.exit(1);
    }
    const kitchenDateISO = kitchenDateArg.trim();
    console.log("\n" + hr("═"));
    console.log(` 🔍  AGGREGATION DEBUG`);
    console.log(hr("═"));
    console.log(` kitchenDate   : ${kitchenDateISO}`);
    console.log(` deliveryArea  : ${deliveryArea ?? "(all)"}`);
    console.log(` deliveryWindow: ${deliveryWindow ?? "(all)"}`);
    console.log(` customerNotes : ${customerNotes ?? "(all)"}`);
    console.log(hr("═") + "\n");
    await (0, db_connection_1.default)();
    // ─── STEP 1: How many orders match the date? ───────────────
    console.log(hr());
    console.log(" STEP 1 — Orders matched by the $match stage");
    console.log(hr());
    const customerNotesFilter = customerNotes === "with_notes"
        ? { $nin: [null, ""] }
        : customerNotes === "without_notes"
            ? { $in: [null, ""] }
            : undefined;
    const matchStage = (0, utils_1.buildMatchStage)({
        kitchenDate: kitchenDateISO,
        deliveryArea,
        deliveryWindow,
        orderStatus: { $ne: orders_types_1.OrderStatus.Cancelled },
        ...(customerNotesFilter ? { customerNotes: customerNotesFilter } : {}),
    });
    const matchedOrders = await order_model_1.default.find(matchStage)
        .select("_id orderStatus deliveryWindow deliveryArea customerNotes meals")
        .lean();
    console.log(`  Total orders matched: ${matchedOrders.length}\n`);
    if (matchedOrders.length === 0) {
        console.log("  ⚠️  No orders found for this date/filter combination.\n");
        await mongoose_1.default.disconnect();
        return;
    }
    // Print each order summary
    console.log(`  ${pad("OrderId", 26)} ${pad("Status", 14)} ${pad("Window", 6)} ${pad("Area", 16)} ${"Notes?"}`);
    console.log("  " + hr("-", 76));
    for (const o of matchedOrders) {
        console.log(`  ${pad(String(o._id), 26)} ${pad(o.orderStatus, 14)} ${pad(o.deliveryWindow ?? "-", 6)} ${pad(o.deliveryArea ?? "-", 16)} ${o.customerNotes ? "YES" : "no"}`);
    }
    // ─── STEP 2: Raw pipeline output (before service processes it) ─
    console.log("\n" + hr());
    console.log(" STEP 2 — Raw MongoDB aggregation rows (per ingredientId+unit group)");
    console.log(hr());
    const rawPipeline = await order_model_1.default.aggregate([
        { $match: matchStage },
        { $unwind: "$meals" },
        { $unwind: "$meals.snapshot.ingredients" },
        {
            // ← shows what the unit strings actually look like BEFORE toLower
            $group: {
                _id: {
                    ingredientId: "$meals.snapshot.ingredients.ingredientId",
                    unit: "$meals.snapshot.ingredients.unit", // raw, un-normalised
                },
                ingredientName: {
                    $first: "$meals.snapshot.ingredients.ingredientName",
                },
                totalQty: { $sum: "$meals.snapshot.ingredients.quantity" },
            },
        },
        {
            $lookup: {
                from: "items",
                localField: "_id.ingredientId",
                foreignField: "_id",
                as: "item",
            },
        },
        { $unwind: { path: "$item", preserveNullAndEmptyArrays: true } },
        {
            $addFields: {
                ingredientName: { $ifNull: ["$item.itemName", "$ingredientName"] },
                itemUnit: { $ifNull: ["$item.unit", "?"] },
            },
        },
        { $sort: { ingredientName: 1, "_id.unit": 1 } },
    ]);
    if (rawPipeline.length === 0) {
        console.log("  ⚠️  Pipeline returned 0 rows.\n");
    }
    else {
        console.log(`  ${pad("ingredientName", 28)} ${rpad("rawUnit", 9)} ${rpad("totalQty", 9)} ${pad("itemUnit", 9)} ${"⚠ unit mismatch?"}`);
        console.log("  " + hr("-", 76));
        // Group by ingredientId to spot duplicate rows for the same ingredient
        const grouped = new Map();
        for (const row of rawPipeline) {
            const key = String(row._id.ingredientId);
            if (!grouped.has(key))
                grouped.set(key, []);
            grouped.get(key).push(row);
        }
        for (const [, rows] of grouped) {
            const hasDuplicates = rows.length > 1;
            for (const row of rows) {
                const rawUnit = row._id.unit ?? "?";
                const itemUnit = row.itemUnit ?? "?";
                const caseWarning = rawUnit !== rawUnit.toLowerCase() ? "⚠ UPPERCASE UNIT" : "";
                const groupWarning = hasDuplicates ? "⚠ SPLIT GROUP" : "";
                const warning = [caseWarning, groupWarning].filter(Boolean).join(" + ");
                console.log(`  ${pad(row.ingredientName ?? "?", 28)} ${rpad(rawUnit, 9)} ${rpad(String(row.totalQty), 9)} ${pad(itemUnit, 9)} ${warning}`);
            }
            if (hasDuplicates) {
                const totalForIngredient = rows.reduce((s, r) => s + Number(r.totalQty), 0);
                console.log(`  ${"".padEnd(28)} ${"".padEnd(9)} ${rpad(`→ should sum to: ${totalForIngredient}`, 30)}`);
            }
        }
    }
    // ─── STEP 3: Final processed result (what the API actually returns) ─
    console.log("\n" + hr());
    console.log(" STEP 3 — Final aggregated result (what the API returns after fix)");
    console.log(hr());
    const orderRepository = new order_repository_1.default();
    const itemRepository = new item_repository_1.default();
    const kitchenStockRepository = new kitchen_stock_repository_1.default();
    const inventoryDeductionRepository = new inventory_deduction_repository_1.default();
    const kitchenStockService = new kitchen_stock_services_1.default(kitchenStockRepository, itemRepository, orderRepository, inventoryDeductionRepository);
    try {
        const finalResult = await kitchenStockService.aggregateKitchenIngredientsService({
            kitchenDateISO,
            deliveryArea,
            deliveryWindow,
            customerNotes,
        });
        if (finalResult.length === 0) {
            console.log("  ⚠️  Final result is empty.\n");
        }
        else {
            console.log(`  ${pad("ingredientName", 30)} ${rpad("requiredQty", 13)} ${"unit"}`);
            console.log("  " + hr("-", 55));
            for (const ing of finalResult) {
                console.log(`  ${pad(ing.ingredientName, 30)} ${rpad(String(ing.requiredQuantity), 13)} ${ing.unit}`);
            }
            console.log("\n  ✅  Total ingredient lines: " + finalResult.length);
        }
    }
    catch (err) {
        console.error("\n  ❌  Service threw an error:", err.message);
    }
    console.log("\n" + hr("═") + "\n");
    await mongoose_1.default.disconnect();
}
runDebug().catch((err) => {
    console.error(err);
    process.exit(1);
});
