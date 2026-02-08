"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class BaseRepository {
    constructor(model) {
        this.create = async (data, session) => {
            const [doc] = await this.model.create([{ ...data }], { session });
            return doc;
        };
        this.findById = async ({ id, options }) => {
            const { lean, select, populate } = options ?? {};
            let query = this.model.findById(id);
            if (select)
                query = query.select(select);
            if (populate)
                query = query.populate(populate);
            return lean ? query.lean() : query;
        };
        this.updateById = async ({ id, update, options }) => {
            const { lean, session } = options ?? {};
            const setUpdate = {};
            for (const key in update) {
                const value = update[key];
                if (value !== undefined) {
                    setUpdate[key] = value;
                }
            }
            if (Object.keys(setUpdate).length === 0)
                return null;
            const mongoUpdate = { $set: setUpdate };
            const query = this.model.findByIdAndUpdate(id, mongoUpdate, {
                new: true,
                session,
            });
            return lean ? query.lean() : query;
        };
        this.findOne = async ({ filter, options }) => {
            const { lean, session, select, populate, sort } = options ?? {};
            let query = this.model.findOne(filter);
            if (select)
                query = query.select(select);
            if (populate)
                query = query.populate(populate);
            if (sort)
                query = query.sort(sort);
            if (session)
                query = query.session(session);
            return lean ? query.lean() : query;
        };
        this.deleteById = async ({ id, session }) => {
            return this.model.findByIdAndDelete(id, { session });
        };
        this.countDoc = async ({ filter = {}, session, includeDeleted = false, }) => {
            const hasIsDeleted = Boolean(this.model.schema?.path?.("isDeleted"));
            const finalFilter = includeDeleted || !hasIsDeleted
                ? filter
                : { ...filter, isDeleted: { $ne: true } };
            const query = this.model.countDocuments(finalFilter);
            return session ? query.session(session) : query;
        };
        this.findOrCreate = async ({ filter, update, session, }) => {
            return this.model
                .findOneAndUpdate(filter, update, {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true,
                session,
            })
                .exec();
        };
        this.findByIdAndUpdate = async ({ id, update, options, }) => {
            const setUpdate = {};
            for (const key in update) {
                const value = update[key];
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
        this.deleteMany = async ({ filter, session }) => {
            return this.model.deleteMany(filter, { session });
        };
        this.updateMany = async ({ filter, update, options }) => {
            return this.model.updateMany(filter, update, options);
        };
        this.updateOne = async ({ filter, update, options }) => {
            return this.model.updateOne(filter, update, options);
        };
        this.bulkWrite = async ({ operations, options, }) => {
            return this.model.bulkWrite(operations, options);
        };
        this.findAllDataInCollection = async ({ filter = {}, options, }) => {
            const { sort, session, lean, select, populate } = options ?? {};
            let query = this.model.find(filter);
            if (select)
                query = query.select(select);
            if (sort)
                query = query.sort(sort);
            if (populate)
                query = query.populate(populate);
            if (session)
                query = query.session(session);
            return lean ? query.lean() : query;
        };
        this.findPaginatedData = async ({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) => {
            const { select, populate, session, lean = true } = options ?? {};
            const safePageIndex = Math.max(0, Math.floor(pageIndex));
            const safePageSize = Math.max(1, Math.floor(pageSize));
            let query = this.model.find(filter);
            if (select)
                query = query.select(select);
            if (populate)
                query = query.populate(populate);
            if (session)
                query = query.session(session);
            query = query
                .sort(sort)
                .skip(safePageIndex * safePageSize)
                .limit(safePageSize);
            const rowsQuery = lean ? query.lean() : query;
            const [rows, totalCount] = await Promise.all([
                rowsQuery.exec(),
                this.countDoc({ filter, session: undefined, includeDeleted: false }),
            ]);
            return { rows: rows, totalCount };
        };
        this.model = model;
    }
}
exports.default = BaseRepository;
