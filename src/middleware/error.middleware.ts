import { ErrorRequestHandler, Response } from "express";
import z from "zod";
import {
  BAD_REQUEST,
  INTERNAL_SERVER_ERROR,
} from "../constants/httpStatusCode";
import {
  clearAuthCookies,
  REFRESH_PATH,
} from "../modules/auth/utils/jwt.utils";
import AppError from "../utils/appError.utils";

const handleZodError = (res: Response, error: z.ZodError) => {
  const errors = error.issues.map((err) => ({
    path: err.path.join("."),
    message: err.message,
  }));

  return res.status(BAD_REQUEST).json({
    errors,
    message: error.message,
  });
};

const handlAppError = (res: Response, error: AppError) => {
  return res.status(error.statusCode).json({
    message: error.message,
    errorCode: error.errorCode,
  });
};

const handleMongoDBError = (res: Response, error: any) => {
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    const value = error.keyValue[field];

    return res.status(BAD_REQUEST).json({
      message: `Duplicate value for '${field}': '${value}'. Please use a different value.`,
    });
  }

  return res.status(INTERNAL_SERVER_ERROR).json({
    message: "Database error occurred",
  });
};

const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  console.log(`PATH ${req.path}`, error);

  if (req.path === REFRESH_PATH) {
    clearAuthCookies(res);
  }

  if (error instanceof z.ZodError) {
    return handleZodError(res, error);
  }

  if (error instanceof AppError) {
    return handlAppError(res, error);
  }

  if (error?.name === "MongoServerError" || error?.code === 11000) {
    return handleMongoDBError(res, error);
  }

  return res.status(INTERNAL_SERVER_ERROR).send("Internal Server Error");
};

export default errorHandler;
