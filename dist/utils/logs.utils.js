"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.customColoredFormat = void 0;
const chalk_1 = __importDefault(require("chalk"));
const winston_1 = require("winston");
const env_1 = require("../config/env");
const colorStatus = (status) => {
    if (status >= 500)
        return chalk_1.default.red(status.toString());
    if (status >= 400)
        return chalk_1.default.yellow(status.toString());
    if (status >= 300)
        return chalk_1.default.cyan(status.toString());
    return chalk_1.default.green(status.toString());
};
const customColoredFormat = (tokens, req, res) => {
    const method = chalk_1.default.blue(tokens.method(req, res));
    const url = chalk_1.default.magenta(tokens.url(req, res));
    const status = colorStatus(parseInt(tokens.status(req, res)));
    const responseTime = chalk_1.default.cyan(`${tokens["response-time"](req, res)} ms`);
    const reqBody = chalk_1.default.gray(tokens["req-body"](req, res));
    return `${method} ${url} ${status} - ${responseTime} ${reqBody}`;
};
exports.customColoredFormat = customColoredFormat;
exports.logger = (0, winston_1.createLogger)({
    level: env_1.LOG_LEVEL,
    format: winston_1.format.combine(winston_1.format.timestamp(), winston_1.format.errors({ stack: true }), winston_1.format.splat(), winston_1.format.json()),
    transports: [new winston_1.transports.Console()],
});
