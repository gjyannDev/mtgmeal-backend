import { z } from "zod";

export const strictQuery = <T extends z.ZodObject>(schema: T) =>
  schema.strict();

export const looseQuery = <T extends z.ZodTypeAny>(schema: T) => schema;
