import catchErrors from "../utils/catchError.utils";

export enum ValidatePartEnum {
  Body = "body",
  Query = "query",
  Params = "params",
}

export const validateRequest = (
  schema: any,
  part: ValidatePartEnum = ValidatePartEnum.Body
) =>
  catchErrors(async (req, res, next) => {
    const parsed = schema.parse(req[part]);

    req[part] = parsed;

    next();
  });
