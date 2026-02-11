import dotenv from "dotenv";
import path from "path";

// Determine which .env file to load based on NODE_ENV
// NODE_ENV should be set via npm scripts (e.g., cross-env NODE_ENV=development)
const environment = process.env.NODE_ENV || "development";
const envFile = `.env.${environment}`;

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

console.log(`[env-loader] Loaded ${envFile} (NODE_ENV=${environment})`);
