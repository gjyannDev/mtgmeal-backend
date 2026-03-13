import mongoose from "mongoose";

export interface IWeeklySlotCounter {
  weekStart: string; // ISO date string e.g. "2026-03-16" (always a Monday)
  count: number;
}

export interface IWeeklySlotCounterDocument
  extends IWeeklySlotCounter, mongoose.Document {}

const weeklySlotCounterSchema = new mongoose.Schema<IWeeklySlotCounterDocument>(
  {
    weekStart: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

const WeeklySlotCounter = mongoose.model<IWeeklySlotCounterDocument>(
  "WeeklySlotCounter",
  weeklySlotCounterSchema,
);

export default WeeklySlotCounter;
