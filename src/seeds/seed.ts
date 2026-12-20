// Same loader as the server: reads .env.<NODE_ENV> (.env.development via npm scripts)
import "../config/env-loader.js";
import connectToMongoDataBase from "@/config/db.connection";
import { seedMap } from "@/seeds";
import type { Model } from "mongoose";

const seedNameArg = process.argv.find((arg) =>
  ["items", "meals", "weeklyMenu"].includes(arg)
);

function isSeedKey(key: string): key is keyof typeof seedMap {
  return key in seedMap;
}

async function seed() {
  try {
    if (!seedNameArg || !isSeedKey(seedNameArg)) {
      throw new Error(
        `❌ Please specify a valid seed: ${Object.keys(seedMap).join(", ")}`
      );
    }

    const seedName = seedNameArg as keyof typeof seedMap;

    await connectToMongoDataBase();
    console.log(`🌱 Seeding ${seedName}...`);

    const { model, data, uniqueKey } = seedMap[seedName] as {
      model: Model<any>;
      data: Array<Record<string, any>>;
      uniqueKey: string | string[];
    };

    for (const entry of data) {
      const filter = Array.isArray(uniqueKey)
        ? Object.fromEntries(uniqueKey.map((key) => [key, entry[key]]))
        : { [uniqueKey]: entry[uniqueKey] };

      await model.updateOne(filter, { $setOnInsert: entry }, { upsert: true });
    }

    console.log(`✅ ${seedName} seeded successfully`);
    process.exit(0);
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  }
}

seed();
