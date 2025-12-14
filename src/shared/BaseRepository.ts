import mongoose, {
  ClientSession,
  Document,
  FilterQuery,
  Model,
  PopulateOptions,
  QueryOptions,
  SortOrder,
  UpdateQuery,
} from "mongoose";

class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  create = async (data: Partial<Document>, session?: ClientSession) => {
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

  findOne = async (
    filter: FilterQuery<Document>,
    options?: { lean?: boolean }
  ) => {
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

  countDoc = async (filter: FilterQuery<Document>, session?: ClientSession) => {
    return session
      ? this.model.countDocuments(filter).session(session)
      : this.model.countDocuments(filter);
  };

  findOrCreate = async (
    filter: FilterQuery<Document>,
    doc: Partial<Document>,
    session?: ClientSession
  ) => {
    return this.model
      .findOneAndUpdate(
        filter,
        { $setOnInsert: doc },
        { upsert: true, new: true, setDefaultsOnInsert: true, session }
      )
      .exec();
  };

  findByIdAndUpdate = async (
    id: string | mongoose.Types.ObjectId,
    update: UpdateQuery<Document>,
    options?: QueryOptions
  ) => {
    return options?.lean
      ? this.model.findByIdAndUpdate(id, update, options).lean()
      : this.model.findByIdAndUpdate(id, update, options);
  };

  deleteMany = async (
    filter: FilterQuery<Document>,
    session?: ClientSession
  ) => {
    return this.model.deleteMany(filter, { session });
  };

  updateMany = async (
    filter: FilterQuery<Document>,
    update: UpdateQuery<Document>,
    session?: ClientSession
  ) => {
    return this.model.updateMany(filter, update, { session });
  };

  findAllDataInCollection = async (
    filter: FilterQuery<Document> = {},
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
