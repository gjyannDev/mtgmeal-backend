import assert from "node:assert";
import AppErrorCode from "../constants/appErrorCode";
import { HttpStatusCode } from "../constants/httpStatusCode";
import AppError from "./appError.utils";

type AppAssertParams = (
  condition: any,
  httpsStatusCode: HttpStatusCode,
  message: string,
  appErrorCode?: AppErrorCode
) => asserts condition;

//Assert a condition and throws and app error if the conditions is falsy.
const appAssert: AppAssertParams = (
  condition,
  httpStatusCode,
  message,
  appErrorCode
) => assert(condition, new AppError(httpStatusCode, message, appErrorCode));

export default appAssert;
