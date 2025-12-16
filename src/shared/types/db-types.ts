import {
  ClientSession,
  Document,
  FilterQuery,
  PopulateOptions,
  UpdateQuery,
} from "mongoose";

export type FindByIdAndUpdateParams<T extends Document> = {
  id: string | T["_id"];
  update: Partial<T> | UpdateQuery<T>;
  options?: {
    lean?: boolean;
    new?: boolean;
  };
};

export type FindPaginatedDataParams<T extends Document> = {
  filter?: FilterQuery<T>;
  pageIndex: number;
  pageSize: number;
  sort?: Record<string, 1 | -1>;
  options?: {
    select?: string | string[] | Record<string, 0 | 1>;
    populate?: PopulateOptions | PopulateOptions[] | string | string[];
    session?: ClientSession;
    lean?: boolean;
  };
};
