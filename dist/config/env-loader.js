"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Determine which .env file to load based on NODE_ENV
// NODE_ENV should be set via npm scripts (e.g., cross-env NODE_ENV=development)
const environment = process.env.NODE_ENV || "development";
const envFile = `.env.${environment}`;
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), envFile) });
console.log(`[env-loader] Loaded ${envFile} (NODE_ENV=${environment})`);
