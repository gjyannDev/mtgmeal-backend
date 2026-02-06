import { BulkWriteOptions } from "mongodb";
import {
  AnyBulkWriteOperation,
  ClientSession,
  Document,
  FilterQuery,
  PopulateOptions,
  SortOrder,
  UpdateQuery,
} from "mongoose";

export type FindByIdAndUpdateParams<T extends Document> = {
  id: string | T["_id"];
  update: Partial<T> | UpdateQuery<T>;
  options?: {
    lean?: boolean;
    new?: boolean;
    session?: ClientSession;
    arrayFilters?: Array<Record<string, any>>;
    runValidators?: boolean;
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

export type FindAllDataInCollectionParams<T extends Document> = {
  filter?: FilterQuery<T>;
  options?: {
    sort?: Record<string, SortOrder>;
    session?: ClientSession;
    lean?: boolean;
    select?: string | string[] | Record<string, 0 | 1>;
    populate?: PopulateOptions | PopulateOptions[] | string | string[];
    limit?: number;
  };
};

export type FindOneAndUpdateParams<T extends Document> = {
  filter: FilterQuery<T>;
  update: UpdateQuery<T>;
  session?: ClientSession;
};

export type FindByIdParams<T extends Document> = {
  id: string | T["_id"];
  options?: {
    lean?: boolean;
    populate?: PopulateOptions | PopulateOptions[] | string | string[];
    select?: string | string[] | Record<string, 0 | 1>;
  };
};

export type FindOneParams<T extends Document> = {
  filter: FilterQuery<T>;
  options?: {
    lean?: boolean;
    session?: ClientSession;
    select?: string | string[] | Record<string, 0 | 1>;
    populate?: PopulateOptions | PopulateOptions[] | string | string[];
    sort?: Record<string, SortOrder>;
  };
};

export type DeleteManyParams<T extends Document> = {
  filter: FilterQuery<T>;
  session?: ClientSession;
};

export type CountDocParams<T extends Document> = {
  filter: FilterQuery<T>;
  session?: ClientSession;
  includeDeleted?: boolean;
};

export type DeleteByIdParams<T extends Document> = {
  id: string | T["_id"];
  session?: ClientSession;
};

export type BulkWriteParams<T extends Document> = {
  operations: AnyBulkWriteOperation<any>[];
  options?: BulkWriteOptions & { session?: ClientSession };
};

export type UpdateOneParams<T extends Document> = {
  filter: FilterQuery<T>;
  update: UpdateQuery<T>;
  options?: {
    session?: ClientSession;
  };
};

export type UpdateManyParams<T extends Document> = {
  filter: FilterQuery<T>;
  update: UpdateQuery<T>;
  options?: {
    session?: ClientSession;
  };
};

export type UpdateByIdParams<T extends Document> = {
  id: string | T["_id"];
  update: UpdateQuery<T>;
  options?: {
    session?: ClientSession;
    lean?: boolean;
    new?: boolean;
  };
};
