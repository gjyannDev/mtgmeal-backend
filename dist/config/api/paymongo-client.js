"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymongoRefundClient = void 0;
const axios_1 = __importDefault(require("axios"));
const env_1 = require("../env");
const authHeader = "Basic " + Buffer.from(env_1.PAYMONGO_SECRET_KEY + ":").toString("base64");
const paymongoClient = axios_1.default.create({
    baseURL: "https://api.paymongo.com/v1",
    headers: {
        accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
    },
});
exports.paymongoRefundClient = axios_1.default.create({
    baseURL: "https://api.paymongo.com",
    headers: {
        accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
    },
});
exports.default = paymongoClient;
