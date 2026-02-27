import {
  IWeeklyMenuDocument,
  IWeeklyMenuModel,
  MenuSlots,
  WeeklyMenuStatus,
} from "@/modules/meal-plans/types/meal.plan.types";
import mongoose, { Query } from "mongoose";

const WeeklyMenuSlotSchema = new mongoose.Schema(
  {
    slot: {
      type: String,
      enum: Object.values(MenuSlots),
      required: true,
    },
    mealId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meals",
      required: true,
    },
  },
  { _id: false },
);

const WeeklyMenuDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    slots: { type: [WeeklyMenuSlotSchema], default: [] },
  },
  { _id: false },
);

const WeeklyMenuSchema = new mongoose.Schema<
  IWeeklyMenuDocument,
  IWeeklyMenuModel
>(
  {
    mealPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meal Plan Category",
      required: true,
    },
    weekStart: { type: String, required: true },
    weekEnd: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(WeeklyMenuStatus),
      default: WeeklyMenuStatus.Draft,
      required: true,
    },
    days: { type: [WeeklyMenuDaySchema], default: [], required: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

WeeklyMenuSchema.index({ mealPlanId: 1, weekStart: 1 }, { unique: true });

WeeklyMenuSchema.pre<Query<any, any>>(/^find/, function (next) {
  this.where({ isDeleted: false });
  next();
});

const WeeklyMenuModel = mongoose.model<IWeeklyMenuDocument, IWeeklyMenuModel>(
  "Weekly Menu",
  WeeklyMenuSchema,
);

export default WeeklyMenuModel;
