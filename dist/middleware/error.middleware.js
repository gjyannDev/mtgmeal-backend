"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const zod_1 = __importDefault(require("zod"));
const httpStatusCode_1 = require("../constants/httpStatusCode");
const jwt_utils_1 = require("../modules/auth/utils/jwt.utils");
const appError_utils_1 = __importDefault(require("../utils/appError.utils"));
const handleZodError = (res, error) => {
    const errors = error.issues.map((err) => ({
        path: err.path.join("."),
        message: err.message,
    }));
    return res.status(httpStatusCode_1.BAD_REQUEST).json({
        errors,
        message: error.message,
    });
};
const handlAppError = (res, error) => {
    return res.status(error.statusCode).json({
        message: error.message,
        errorCode: error.errorCode,
    });
};
const handleMongoDBError = (res, error) => {
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        const value = error.keyValue[field];
        return res.status(httpStatusCode_1.BAD_REQUEST).json({
            message: `Duplicate value for '${field}': '${value}'. Please use a different value.`,
        });
    }
    return res.status(httpStatusCode_1.INTERNAL_SERVER_ERROR).json({
        message: "Database error occurred",
    });
};
const errorHandler = (error, req, res, next) => {
    console.log(`PATH ${req.path}`, error);
    if (req.path === jwt_utils_1.REFRESH_PATH) {
        (0, jwt_utils_1.clearAuthCookies)(res);
    }
    if (error instanceof zod_1.default.ZodError) {
        return handleZodError(res, error);
    }
    if (error instanceof appError_utils_1.default) {
        return handlAppError(res, error);
    }
    if (error?.name === "MongoServerError" || error?.code === 11000) {
        return handleMongoDBError(res, error);
    }
    return res.status(httpStatusCode_1.INTERNAL_SERVER_ERROR).send("Internal Server Error");
};
exports.default = errorHandler;
