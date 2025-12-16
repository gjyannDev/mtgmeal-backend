import { Response } from "express";

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export const responseHandler = (req: any, res: Response, next: any) => {
  const originalJson = res.json.bind(res);

  res.json = function (data: any) {
    // Don't wrap error responses or already wrapped responses
    if (
      data &&
      typeof data === "object" &&
      !data.message &&
      !data.errorCode &&
      !data.errors
    ) {
      return originalJson.call(this, {
        data,
        message: "Success",
      });
    }
    return originalJson.call(this, data);
  };

  next();
};
