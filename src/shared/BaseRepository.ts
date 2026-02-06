import mongoose, {
  ClientSession,
  Document,
  FilterQuery,
  Model,
  UpdateQuery,
} from "mongoose";
import { AnyBulkWriteOperation, BulkWriteOptions } from "mongodb";
import {
  BulkWriteParams,
  CountDocParams,
  DeleteByIdParams,
  DeleteManyParams,
  FindAllDataInCollectionParams,
  FindByIdAndUpdateParams,
  FindByIdParams,
  FindOneAndUpdateParams,
  FindOneParams,
  FindPaginatedDataParams,
  UpdateByIdParams,
  UpdateManyParams,
  UpdateOneParams,
} from "./types/db-types";

class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  create = async (data: Partial<T>, session?: ClientSession) => {
    const [doc] = await this.model.create([{ ...data }], { session });

    return doc;
  };

  findById = async ({ id, options }: FindByIdParams<T>) => {
    const { lean, select, populate } = options ?? {};

    let query = this.model.findById(id);

    if (select) query = query.select(select);
    if (populate) query = query.populate(populate as any);

    return lean ? query.lean() : query;
  };

  updateById = async ({ id, update, options }: UpdateByIdParams<T>) => {
    const { lean, session } = options ?? {};

    const setUpdate: any = {};
    for (const key in update) {
      const value = (update as any)[key];
      if (value !== undefined) {
        setUpdate[key] = value;
      }
    }

    if (Object.keys(setUpdate).length === 0) return null;

    const mongoUpdate = { $set: setUpdate } as any;

    const query = this.model.findByIdAndUpdate(id, mongoUpdate, {
      new: true,
      session,
    });

    return lean ? query.lean() : query;
  };

  findOne = async ({ filter, options }: FindOneParams<T>) => {
    const { lean, session, select, populate, sort } = options ?? {};

    let query = this.model.findOne(filter);

    if (select) query = query.select(select);
    if (populate) query = query.populate(populate as any);
    if (sort) query = query.sort(sort);
    if (session) query = query.session(session);

    return lean ? query.lean() : query;
  };

  deleteById = async ({ id, session }: DeleteByIdParams<T>) => {
    return this.model.findByIdAndDelete(id, { session });
  };

  countDoc = async ({
    filter = {},
    session,
    includeDeleted = false,
  }: CountDocParams<T>) => {
    const hasIsDeleted = Boolean(
      (this.model as any).schema?.path?.("isDeleted"),
    );
    const finalFilter: FilterQuery<T> =
      includeDeleted || !hasIsDeleted
        ? filter
        : { ...filter, isDeleted: { $ne: true } };

    const query = this.model.countDocuments(finalFilter);
    return session ? query.session(session) : query;
  };

  findOrCreate = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<T>) => {
    return this.model
      .findOneAndUpdate(filter, update, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        session,
      })
      .exec();
  };

  findByIdAndUpdate = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<T>) => {
    const setUpdate: any = {};

    for (const key in update) {
      const value = (update as any)[key];
      if (value !== undefined) {
        setUpdate[key] = value;
      }
    }

    const session = options?.session;

    if (Object.keys(setUpdate).length === 0) {
      return null;
    }

    const mongoUpdate = { $set: setUpdate };

    const query = this.model.findByIdAndUpdate(id, mongoUpdate, {
      ...options,
      new: true,
      session,
    });

    return options?.lean ? query.lean() : query;
  };

  deleteMany = async ({ filter, session }: DeleteManyParams<T>) => {
    return this.model.deleteMany(filter, { session });
  };

  updateMany = async ({ filter, update, options }: UpdateManyParams<T>) => {
    return this.model.updateMany(filter, update, options);
  };

  updateOne = async ({ filter, update, options }: UpdateOneParams<T>) => {
    return this.model.updateOne(filter, update, options);
  };

  bulkWrite = async ({
    operations,
    options,
  }: BulkWriteParams<T>): Promise<mongoose.mongo.BulkWriteResult> => {
    return this.model.bulkWrite(operations as any, options);
  };

  findAllDataInCollection = async ({
    filter = {},
    options,
  }: FindAllDataInCollectionParams<T>) => {
    const { sort, session, lean, select, populate } = options ?? {};

    let query = this.model.find(filter);

    if (select) query = query.select(select);
    if (sort) query = query.sort(sort);
    if (populate) query = query.populate(populate as any);
    if (session) query = query.session(session);

    return lean ? query.lean() : query;
  };

  findPaginatedData = async ({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<T>): Promise<{
    rows: Document<T>[];
    totalCount: number;
  }> => {
    const { select, populate, session, lean = true } = options ?? {};

    const safePageIndex = Math.max(0, Math.floor(pageIndex));
    const safePageSize = Math.max(1, Math.floor(pageSize));

    let query = this.model.find(filter);

    if (select) query = query.select(select as any);
    if (populate) query = query.populate(populate as any);
    if (session) query = query.session(session);

    query = query
      .sort(sort)
      .skip(safePageIndex * safePageSize)
      .limit(safePageSize);

    const rowsQuery = lean ? query.lean() : query;

    const [rows, totalCount] = await Promise.all([
      rowsQuery.exec(),
      this.countDoc({ filter, session: undefined, includeDeleted: false }),
    ]);

    return { rows: rows as Document<T>[], totalCount };
  };
}

export default BaseRepository;
