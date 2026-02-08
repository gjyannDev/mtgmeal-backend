"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.weeklyMenusSeed = void 0;
const mongoose_1 = require("mongoose");
exports.weeklyMenusSeed = [
    {
        mealPlanId: new mongoose_1.Types.ObjectId("695bf20f5388d293cad2a281"),
        weekStart: "2026-01-19",
        weekEnd: "2026-01-23",
        status: "draft",
        isDeleted: false,
        deletedAt: null,
        days: [
            {
                date: "2026-01-19",
                slots: [
                    {
                        slot: "breakfast",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae16873e"),
                    },
                    {
                        slot: "snack",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae168740"),
                    },
                    {
                        slot: "meal1",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae168743"),
                    },
                    {
                        slot: "meal2",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168751"),
                    },
                    {
                        slot: "meal3",
                        mealId: new mongoose_1.Types.ObjectId("6963626432b88e52ae168756"),
                    },
                ],
            },
            {
                date: "2026-01-20",
                slots: [
                    {
                        slot: "breakfast",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae16873f"),
                    },
                    {
                        slot: "snack",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae16874d"),
                    },
                    {
                        slot: "meal1",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae168741"),
                    },
                    {
                        slot: "meal2",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168752"),
                    },
                    {
                        slot: "meal3",
                        mealId: new mongoose_1.Types.ObjectId("6963626432b88e52ae168757"),
                    },
                ],
            },
            {
                date: "2026-01-21",
                slots: [
                    {
                        slot: "breakfast",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae16874b"),
                    },
                    {
                        slot: "snack",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae16874e"),
                    },
                    {
                        slot: "meal1",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae168742"),
                    },
                    {
                        slot: "meal2",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168753"),
                    },
                    {
                        slot: "meal3",
                        mealId: new mongoose_1.Types.ObjectId("6963626432b88e52ae168758"),
                    },
                ],
            },
            {
                date: "2026-01-22",
                slots: [
                    {
                        slot: "breakfast",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae16874c"),
                    },
                    {
                        slot: "snack",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae16874f"),
                    },
                    {
                        slot: "meal1",
                        mealId: new mongoose_1.Types.ObjectId("6963614f32b88e52ae168743"),
                    },
                    {
                        slot: "meal2",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168754"),
                    },
                    {
                        slot: "meal3",
                        mealId: new mongoose_1.Types.ObjectId("6963626432b88e52ae168759"),
                    },
                ],
            },
            {
                date: "2026-01-23",
                slots: [
                    {
                        slot: "breakfast",
                        mealId: new mongoose_1.Types.ObjectId("696362f332b88e52ae16875f"),
                    },
                    {
                        slot: "snack",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168750"),
                    },
                    {
                        slot: "meal1",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168751"),
                    },
                    {
                        slot: "meal2",
                        mealId: new mongoose_1.Types.ObjectId("6963626332b88e52ae168755"),
                    },
                    {
                        slot: "meal3",
                        mealId: new mongoose_1.Types.ObjectId("6963626432b88e52ae16875c"),
                    },
                ],
            },
        ],
    },
];
