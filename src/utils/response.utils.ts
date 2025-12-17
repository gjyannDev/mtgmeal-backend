import { Response } from "express";
import { CREATED, NO_CONTENT, OK } from "../constants/httpStatusCode";

export const responseFactory = () => ({
  ok<T>(res: Response, data: T, message = "Success") {
    return res.status(OK).json({ data, message });
  },

  created<T>(res: Response, data: T, message = "Created") {
    return res.status(CREATED).json({ data, message });
  },

  noContent(res: Response) {
    return res.status(NO_CONTENT).send();
  },
});

const response = responseFactory();

export default response;
