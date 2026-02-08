"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.looseQuery = exports.strictQuery = void 0;
const strictQuery = (schema) => schema.strict();
exports.strictQuery = strictQuery;
const looseQuery = (schema) => schema;
exports.looseQuery = looseQuery;
