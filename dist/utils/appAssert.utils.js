"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = __importDefault(require("node:assert"));
const appError_utils_1 = __importDefault(require("./appError.utils"));
//Assert a condition and throws and app error if the conditions is falsy.
const appAssert = (condition, httpStatusCode, message, appErrorCode) => (0, node_assert_1.default)(condition, new appError_utils_1.default(httpStatusCode, message, appErrorCode));
exports.default = appAssert;
