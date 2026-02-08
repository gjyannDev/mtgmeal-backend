"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mealsSeed = void 0;
const mongoose_1 = require("mongoose");
exports.mealsSeed = [
    // ======================
    // 🥞 BREAKFAST (3)
    // ======================
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76d5e1d2b4294473bdbf"),
        mealName: "High Protein Breakfast Omelette",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168720"),
                quantity: 3,
                unit: "pc",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872a"),
                quantity: 0.01,
                unit: "L",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76d5e1d2b4294473bdbf"),
        mealName: "Banana Oat Breakfast Bowl",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871d"),
                quantity: 0.08,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168725"),
                quantity: 0.15,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168721"),
                quantity: 0.25,
                unit: "L",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76d5e1d2b4294473bdbf"),
        mealName: "Mango Milk Oatmeal",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871d"),
                quantity: 0.08,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168726"),
                quantity: 0.12,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168721"),
                quantity: 0.25,
                unit: "L",
            },
        ],
        isDeleted: false,
    },
    // ======================
    // 🍫 SNACK (4)
    // ======================
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76dbe1d2b4294473bdc4"),
        mealName: "Protein Snack Bar",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168724"),
                quantity: 1,
                unit: "pc",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76dbe1d2b4294473bdc4"),
        mealName: "Boiled Eggs Snack",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168720"),
                quantity: 2,
                unit: "pc",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76dbe1d2b4294473bdc4"),
        mealName: "Banana Snack",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168725"),
                quantity: 0.2,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76dbe1d2b4294473bdc4"),
        mealName: "Fruit Mix Snack",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168727"),
                quantity: 0.25,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    // ======================
    // 🍗 MEAL ONE (3)
    // ======================
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e1e1d2b4294473bdc9"),
        mealName: "Grilled Chicken with Rice",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"),
                quantity: 0.15,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e1e1d2b4294473bdc9"),
        mealName: "Chicken Meatballs with Pasta",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168719"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871e"),
                quantity: 0.12,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168720"),
                quantity: 1,
                unit: "pc",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e1e1d2b4294473bdc9"),
        mealName: "Chicken Stir Fry Noodles",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871f"),
                quantity: 0.14,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae168728"),
                quantity: 0.1,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    // ======================
    // 🍛 MEAL TWO (5)
    // ======================
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e5e1d2b4294473bdce"),
        mealName: "Chicken Adobo Rice Bowl",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.2,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"),
                quantity: 0.15,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e5e1d2b4294473bdce"),
        mealName: "Butter Chicken Rice",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168723"),
                quantity: 0.02,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871c"),
                quantity: 0.15,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e5e1d2b4294473bdce"),
        mealName: "Chicken Veggie Rice",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae168728"),
                quantity: 0.12,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"),
                quantity: 0.15,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e5e1d2b4294473bdce"),
        mealName: "Chicken Fried Rice",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"),
                quantity: 0.15,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168720"),
                quantity: 1,
                unit: "pc",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168719"),
                quantity: 0.12,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e5e1d2b4294473bdce"),
        mealName: "Chicken Garlic Rice",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"),
                quantity: 0.15,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872d"),
                quantity: 0.01,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    // ======================
    // 🇵🇭 MEAL THREE (4)
    // ======================
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e9e1d2b4294473bdd3"),
        mealName: "Classic Chicken Adobo",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.2,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872b"),
                quantity: 0.03,
                unit: "L",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872c"),
                quantity: 0.02,
                unit: "L",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e9e1d2b4294473bdd3"),
        mealName: "Chicken Soy Garlic",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872b"),
                quantity: 0.03,
                unit: "L",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872d"),
                quantity: 0.01,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e9e1d2b4294473bdd3"),
        mealName: "Pepper Chicken Stir Fry",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872e"),
                quantity: 0.003,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76e9e1d2b4294473bdd3"),
        mealName: "Chicken Veggie Stir Fry",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae168728"),
                quantity: 0.15,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871a"),
                quantity: 0.18,
                unit: "kg",
            },
        ],
        isDeleted: false,
    },
    {
        mealCategoryId: new mongoose_1.Types.ObjectId("695b76d5e1d2b4294473bdbf"), // Breakfast
        mealName: "Egg and Rice Breakfast Bowl",
        ingredientEntry: [
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae168720"), // Eggs
                quantity: 2,
                unit: "pc",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4c32b88e52ae16871b"), // White Rice
                quantity: 0.12,
                unit: "kg",
            },
            {
                ingredientId: new mongoose_1.Types.ObjectId("69635e4d32b88e52ae16872a"), // Olive Oil
                quantity: 0.008,
                unit: "L",
            },
        ],
        isDeleted: false,
    },
];
