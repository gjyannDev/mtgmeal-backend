"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const weeklySlotCounterSchema = new mongoose_1.default.Schema({
    weekStart: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
}, { timestamps: true });
const WeeklySlotCounter = mongoose_1.default.model("WeeklySlotCounter", weeklySlotCounterSchema);
exports.default = WeeklySlotCounter;
