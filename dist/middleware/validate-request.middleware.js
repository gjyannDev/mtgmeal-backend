"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateRequest = exports.ValidatePartEnum = void 0;
const catchError_utils_1 = __importDefault(require("../utils/catchError.utils"));
var ValidatePartEnum;
(function (ValidatePartEnum) {
    ValidatePartEnum["Body"] = "body";
    ValidatePartEnum["Query"] = "query";
    ValidatePartEnum["Params"] = "params";
})(ValidatePartEnum || (exports.ValidatePartEnum = ValidatePartEnum = {}));
const validateRequest = (schemas) => (0, catchError_utils_1.default)(async (req, res, next) => {
    for (const part of Object.keys(schemas)) {
        if (!schemas[part])
            continue;
        const parsed = schemas[part].parse(req[part]);
        // Express doesn't allow setting query directly, skip assignment for query
        if (part !== ValidatePartEnum.Query) {
            req[part] = parsed;
        }
    }
    next();
});
exports.validateRequest = validateRequest;
