"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSchedules = registerSchedules;
const agenda_client_1 = __importDefault(require("./agenda.client"));
const baseOptions = {
    timezone: "Asia/Manila",
    skipImmediate: true,
};
async function registerSchedules() {
    await agenda_client_1.default.every("59 23 * * *", "deduct daily kitchen stock", { cronTime: "59 23 * * *" }, {
        ...baseOptions,
        unique: {
            name: "deduct daily kitchen stock",
            "data.cronTime": "59 23 * * *",
        },
    });
    await agenda_client_1.default.every("0 8 * * *", "check stock alerts", { cronTime: "0 8 * * *" }, {
        ...baseOptions,
        unique: { name: "check stock alerts", "data.cronTime": "0 8 * * *" },
    });
    await agenda_client_1.default.every("59 23 * * *", "check stock alerts", { cronTime: "59 23 * * *" }, {
        ...baseOptions,
        unique: { name: "check stock alerts", "data.cronTime": "59 23 * * *" },
    });
    await agenda_client_1.default.every("0 18 * * 4", "weekly menu reminder", { cronTime: "0 18 * * 4" }, {
        ...baseOptions,
        unique: { name: "weekly menu reminder", "data.cronTime": "0 18 * * 4" },
    });
    await agenda_client_1.default.every("0 9 * * *", "subscription ending reminder", { cronTime: "0 9 * * *" }, {
        ...baseOptions,
        unique: {
            name: "subscription ending reminder",
            "data.cronTime": "0 9 * * *",
        },
    });
    await agenda_client_1.default.every("0 0 * * *", "expire subscriptions", { cronTime: "0 0 * * *" }, {
        ...baseOptions,
        unique: { name: "expire subscriptions", "data.cronTime": "0 0 * * *" },
    });
    await agenda_client_1.default.every("59 23 * * *", "flag stale orders", { cronTime: "59 23 * * *" }, {
        ...baseOptions,
        unique: { name: "flag stale orders", "data.cronTime": "59 23 * * *" },
    });
    await agenda_client_1.default.every("0 * * * *", "auto approve stale cancellations", { cronTime: "0 * * * *" }, {
        ...baseOptions,
        unique: {
            name: "auto approve stale cancellations",
            "data.cronTime": "0 * * * *",
        },
    });
    await agenda_client_1.default.every("0 3 * * *", "sync weekly slot counters", { cronTime: "0 3 * * *" }, {
        ...baseOptions,
        unique: {
            name: "sync weekly slot counters",
            "data.cronTime": "0 3 * * *",
        },
    });
}
