import mongoose, {
  ClientSession,
  Document,
  FilterQuery,
  Model,
  PopulateOptions,
  SortOrder,
  UpdateQuery,
} from "mongoose";
import { NOT_FOUND } from "../constants/httpStatusCode";
import appAssert from "../utils/appAssert.utils";
import { FindByIdAndUpdateParams } from "./types/db-types";

class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  create = async (data: Partial<T>, session?: ClientSession) => {
    const [doc] = await this.model.create([{ ...data }], { session });

    return doc;
  };

  findById = async (
    id: string | mongoose.Types.ObjectId,
    options?: { lean?: boolean }
  ) => {
    return options?.lean
      ? this.model.findById(id).lean()
      : this.model.findById(id);
  };

  findOne = async (filter: FilterQuery<T>, options?: { lean?: boolean }) => {
    return options?.lean
      ? this.model.findOne(filter).lean()
      : this.model.findOne(filter);
  };

  deleteById = async (
    id: string | mongoose.Types.ObjectId,
    session?: ClientSession
  ) => {
    return this.model.findByIdAndDelete(id, { session });
  };

  countDoc = async (filter: FilterQuery<T>, session?: ClientSession) => {
    return session
      ? this.model.countDocuments(filter).session(session)
      : this.model.countDocuments(filter);
  };

  findOrCreate = async (
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    session?: ClientSession
  ) => {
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

    if (Object.keys(setUpdate).length === 0) {
      return options?.lean
        ? await this.model.findById(id).lean()
        : await this.model.findById(id);
    }

    const mongoUpdate = { $set: setUpdate };

    return options?.lean
      ? await this.model
          .findByIdAndUpdate(id, mongoUpdate, { ...options, new: true })
          .lean()
      : await this.model.findByIdAndUpdate(id, mongoUpdate, {
          ...options,
          new: true,
        });
  };

  deleteMany = async (filter: FilterQuery<T>, session?: ClientSession) => {
    return this.model.deleteMany(filter, { session });
  };

  updateMany = async (
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    session?: ClientSession
  ) => {
    return this.model.updateMany(filter, update, { session });
  };

  findAllDataInCollection = async (
    filter: FilterQuery<T> = {},
    options?: {
      sort?: Record<string, SortOrder>;
      session?: ClientSession;
      lean?: boolean;
      select?: string | string[] | Record<string, 0 | 1>;
    }
  ) => {
    const { sort, session, lean, select } = options ?? {};

    let query = this.model.find(filter);

    if (select) query = query.select(select);
    if (sort) query = query.sort(sort);
    if (session) query = query.session(session);

    return lean ? query.lean() : query;
  };

  findPaginatedData = async (
    filter: FilterQuery<T> = {},
    pageIndex: number = 0,
    pageSize: number = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 },
    options?: {
      select?: string | string[] | Record<string, 0 | 1>;
      populate?: PopulateOptions | PopulateOptions[] | string | string[];
      session?: ClientSession;
      lean?: boolean;
    }
  ): Promise<{ rows: Document<T>[]; totalCount: number }> => {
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
      this.countDoc(filter),
    ]);

    return { rows: rows as Document<T>[], totalCount };
  };
}

export default BaseRepository;
