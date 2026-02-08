"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_1 = __importDefault(require("agenda"));
const env_1 = require("../config/env");
const agenda = new agenda_1.default({
    db: { address: env_1.MONGO_URL, collection: "jobs" },
});
agenda.on("start", (job) => console.log(`Job ${job.attrs.name} starting with data:`, job.attrs.data));
agenda.on("success", (job) => console.log(`Job ${job.attrs.name} finished successfully`));
agenda.on("fail", (err, job) => console.error(`Job ${job.attrs.name} failed:`, err.message));
exports.default = agenda;
