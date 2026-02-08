"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSchedules = registerSchedules;
const agenda_client_1 = __importDefault(require("./agenda.client"));
async function registerSchedules() {
    // Cancel existing jobs to prevent duplicates on server restart
    await agenda_client_1.default.cancel({ name: "deduct daily kitchen stock" });
    await agenda_client_1.default.cancel({ name: "check stock alerts" });
    await agenda_client_1.default.cancel({ name: "weekly menu reminder" });
    await agenda_client_1.default.cancel({ name: "subscription ending reminder" });
    // 23:59 every day
    await agenda_client_1.default.every("59 23 * * *", "deduct daily kitchen stock", {}, { timezone: "Asia/Manila", skipImmediate: true });
    // NEW: Check stock alerts twice daily
    // 8 AM - Morning check (start day with alert awareness)
    // 4 PM - Afternoon check (after day's activity)
    await agenda_client_1.default.every("0 8,16 * * *", "check stock alerts", {}, { timezone: "Asia/Manila", skipImmediate: true });
    // Weekly menu reminder - Every Thursday at 6 PM
    // Reminds admins to publish the weekly menu for next week
    await agenda_client_1.default.every("0 18 * * 4", "weekly menu reminder", {}, { timezone: "Asia/Manila", skipImmediate: true });
    // Subscription ending reminder - Every day at 9 AM
    // Reminds customers 3 days and 1 day before their subscription ends
    await agenda_client_1.default.every("0 9 * * *", "subscription ending reminder", {}, { timezone: "Asia/Manila", skipImmediate: true });
}
