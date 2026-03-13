"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncAllWeeklySlotCounters = exports.releaseWeeklySlot = exports.reserveWeeklySlot = void 0;
const weekly_slot_counter_model_1 = __importDefault(require("../models/weekly-slot-counter.model"));
const subscription_model_1 = __importDefault(require("../models/subscription.model"));
const orders_types_1 = require("../types/orders.types");
const logs_utils_1 = require("../../../utils/logs.utils");
/**
 * Atomically reserve a weekly subscription slot.
 *
 * Uses findOneAndUpdate with a condition `count < maxPerWeek` so that
 * only ONE concurrent caller can claim the last slot — the loser gets
 * `null` back and knows the week is full.
 *
 * On first access for a weekStart, the counter is lazy-seeded from
 * the actual active subscription count so no migration is needed.
 */
const reserveWeeklySlot = async (weekStart, maxPerWeek) => {
    // Try the atomic increment first (fast path)
    const result = await weekly_slot_counter_model_1.default.findOneAndUpdate({ weekStart, count: { $lt: maxPerWeek } }, { $inc: { count: 1 } }, { new: true });
    if (result)
        return true;
    // If null, either the doc doesn't exist yet or the week is truly full.
    // Check if the counter document exists at all.
    const existing = await weekly_slot_counter_model_1.default.findOne({ weekStart }).lean();
    if (existing) {
        // Document exists and count >= maxPerWeek — week is full
        return false;
    }
    // Lazy-seed: counter doesn't exist yet — seed from actual subscription count
    const actualCount = await getActualSubscriptionCount(weekStart);
    if (actualCount >= maxPerWeek) {
        // Already at capacity even without a counter doc — create it at the real count
        await weekly_slot_counter_model_1.default.findOneAndUpdate({ weekStart }, { $setOnInsert: { count: actualCount } }, { upsert: true });
        return false;
    }
    // Seed with actualCount and atomically try to claim a slot
    await weekly_slot_counter_model_1.default.findOneAndUpdate({ weekStart }, { $setOnInsert: { count: actualCount } }, { upsert: true });
    // Now retry the atomic reserve
    const retryResult = await weekly_slot_counter_model_1.default.findOneAndUpdate({ weekStart, count: { $lt: maxPerWeek } }, { $inc: { count: 1 } }, { new: true });
    return retryResult !== null;
};
exports.reserveWeeklySlot = reserveWeeklySlot;
/**
 * Release a previously reserved weekly slot.
 * Called when payment fails, expires, or subscription is cancelled.
 */
const releaseWeeklySlot = async (weekStart) => {
    const result = await weekly_slot_counter_model_1.default.findOneAndUpdate({ weekStart, count: { $gt: 0 } }, { $inc: { count: -1 } }, { new: true });
    if (result) {
        logs_utils_1.logger.info("Released weekly slot for %s — new count: %d", weekStart, result.count);
    }
    else {
        logs_utils_1.logger.warn("Attempted to release slot for %s but counter was already 0 or missing", weekStart);
    }
};
exports.releaseWeeklySlot = releaseWeeklySlot;
/**
 * Get the actual active subscription count for a specific weekStart
 * by querying the Subscriptions collection directly.
 */
const getActualSubscriptionCount = async (weekStart) => {
    const startDate = new Date(weekStart);
    const result = await subscription_model_1.default.aggregate([
        {
            $match: {
                subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
                startDate,
            },
        },
        {
            $group: {
                _id: null,
                count: { $sum: "$quantity" },
            },
        },
    ]);
    return result[0]?.count ?? 0;
};
/**
 * Sync all upcoming weekly slot counters with actual subscription counts.
 * Prevents counter drift from lost webhooks or edge cases.
 * Intended to be called by a daily cron job.
 */
const syncAllWeeklySlotCounters = async () => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    // Get all counter docs for upcoming weeks
    const counters = await weekly_slot_counter_model_1.default.find({
        weekStart: { $gte: now.toISOString().split("T")[0] },
    }).lean();
    for (const counter of counters) {
        const actualCount = await getActualSubscriptionCount(counter.weekStart);
        if (actualCount !== counter.count) {
            await weekly_slot_counter_model_1.default.updateOne({ weekStart: counter.weekStart }, { $set: { count: actualCount } });
            logs_utils_1.logger.info("Synced weekly slot counter for %s: %d → %d", counter.weekStart, counter.count, actualCount);
        }
    }
};
exports.syncAllWeeklySlotCounters = syncAllWeeklySlotCounters;
