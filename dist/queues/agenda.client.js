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
agenda.on("start", (job) => {
    console.log(`[AGENDA] ▶  START   | ${new Date().toISOString()} | ${job.attrs.name}`);
});
agenda.on("success", (job) => {
    const duration = job.attrs.lastFinishedAt && job.attrs.lastRunAt
        ? `${new Date(job.attrs.lastFinishedAt).getTime() - new Date(job.attrs.lastRunAt).getTime()}ms`
        : "N/A";
    console.log(`[AGENDA] ✅ SUCCESS | ${new Date().toISOString()} | ${job.attrs.name} | duration: ${duration}`);
});
agenda.on("fail", (err, job) => {
    console.error(`[AGENDA] ❌ FAILED  | ${new Date().toISOString()} | ${job.attrs.name} | error: ${err.message}`);
});
exports.default = agenda;
