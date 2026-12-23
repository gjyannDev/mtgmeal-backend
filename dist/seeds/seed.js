"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Same loader as the server: reads .env.<NODE_ENV> (.env.development via npm scripts)
require("../config/env-loader.js");
const db_connection_1 = __importDefault(require("../config/db.connection"));
const seeds_1 = require("../seeds");
const seedNameArg = process.argv.find((arg) => ["items", "meals", "weeklyMenu"].includes(arg));
function isSeedKey(key) {
    return key in seeds_1.seedMap;
}
async function seed() {
    try {
        if (!seedNameArg || !isSeedKey(seedNameArg)) {
            throw new Error(`❌ Please specify a valid seed: ${Object.keys(seeds_1.seedMap).join(", ")}`);
        }
        const seedName = seedNameArg;
        await (0, db_connection_1.default)();
        console.log(`🌱 Seeding ${seedName}...`);
        const { model, data, uniqueKey } = seeds_1.seedMap[seedName];
        for (const entry of data) {
            const filter = Array.isArray(uniqueKey)
                ? Object.fromEntries(uniqueKey.map((key) => [key, entry[key]]))
                : { [uniqueKey]: entry[uniqueKey] };
            await model.updateOne(filter, { $setOnInsert: entry }, { upsert: true });
        }
        console.log(`✅ ${seedName} seeded successfully`);
        process.exit(0);
    }
    catch (error) {
        console.error("❌ Seed failed:", error);
        process.exit(1);
    }
}
seed();
