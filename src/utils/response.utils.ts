import { Response } from "express";
import {
  OK,
  CREATED,
  NO_CONTENT,
} from "../constants/httpStatusCode";

export type ApiResponse<T = undefined> = {
  success: boolean;
  message: string;
  data?: T;
};

export const responseFactory = () => ({
  ok<T>(
    res: Response,
    data?: T,
    message = "Success"
  ) {
    const body: ApiResponse<T> = {
      success: true,
      message,
      ...(data !== undefined ? { data } : {}),
    };

    return res.status(OK).json(body);
  },

  created<T>(
    res: Response,
    data: T,
    message = "Created"
  ) {
    const body: ApiResponse<T> = {
      success: true,
      message,
      data,
    };

    return res.status(CREATED).json(body);
  },

  noContent(res: Response) {
    return res.status(NO_CONTENT).send();
  },
});

const response = responseFactory();
export default response;
