import { Document, QueryOptions, UpdateQuery } from "mongoose";

export type FindByIdAndUpdateParams<T extends Document> = {
  id: string | T["_id"];
  update: Partial<T> | UpdateQuery<T>;
  options?: {
    lean?: boolean;
    new?: boolean
  };
};
