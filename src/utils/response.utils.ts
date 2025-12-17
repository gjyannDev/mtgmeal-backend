import { Response } from "express";

export const responseFactory = () => ({
  ok<T>(res: Response, data: T, message = "Success") {
    return res.status(200).json({ data, message });
  },

  created<T>(res: Response, data: T, message = "Created") {
    return res.status(201).json({ data, message });
  },

  noContent(res: Response) {
    return res.status(204).send();
  },
});

const response = responseFactory();

export default response;
