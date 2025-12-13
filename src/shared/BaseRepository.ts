import mongoose, {
  ClientSession,
  Document,
  FilterQuery,
  Model,
  PopulateOptions,
  UpdateQuery,
} from "mongoose";

class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  async create(data: Partial<Document>, session?: ClientSession) {
    const [doc] = await this.model.create([{ ...data }], { session });

    return doc;
  }

  async findById(id: string | mongoose.Types.ObjectId) {
    return this.model.findById(id);
  }

  async findOne(filter: FilterQuery<Document>) {
    return this.model.findOne(filter);
  }

  async deleteById(
    id: string | mongoose.Types.ObjectId,
    session?: ClientSession
  ) {
    return this.model.findByIdAndDelete(id, { session });
  }

  async countDoc(filter: FilterQuery<Document>, session?: ClientSession) {
    return session
      ? this.model.countDocuments(filter).session(session)
      : this.model.countDocuments(filter);
  }

  async findOrCreate(
    filter: FilterQuery<Document>,
    doc: Partial<Document>,
    session?: ClientSession
  ) {
    return this.model
      .findOneAndUpdate(
        filter,
        { $setOnInsert: doc },
        { upsert: true, new: true, setDefaultsOnInsert: true, session }
      )
      .exec();
  }

  async findByIdAndUpdate(
    id: string | mongoose.Types.ObjectId,
    update: UpdateQuery<Document>,
    options?: mongoose.QueryOptions
  ) {
    return this.model.findByIdAndUpdate(id, update, options);
  }

  async deleteMany(filter: FilterQuery<Document>, session?: ClientSession) {
    return this.model.deleteMany(filter, { session });
  }

  async findPaginatedData(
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
  ): Promise<{ rows: Document<T>[]; totalCount: number }> {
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
  }
}

export default BaseRepository;
