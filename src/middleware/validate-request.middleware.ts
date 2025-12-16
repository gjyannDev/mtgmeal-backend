import catchErrors from "../utils/catchError.utils";

export enum ValidatePartEnum {
  Body = "body",
  Query = "query",
  Params = "params",
}

export const validateRequest = (
  schemas: Partial<Record<ValidatePartEnum, any>>
) =>
  catchErrors(async (req, res, next) => {
    for (const part of Object.keys(schemas) as ValidatePartEnum[]) {
      if (!schemas[part]) continue;

      const parsed = schemas[part]!.parse(req[part]);

      // Express doesn't allow setting query directly, skip assignment for query
      if (part !== ValidatePartEnum.Query) {
        (req as any)[part] = parsed;
      }
    }

    next();
  });
