import mongoose, {
  ClientSession,
  Document,
  FilterQuery,
  UpdateQuery,
} from "mongoose";
import { logger } from "../utils/logs.utils";
import BaseRepository from "./BaseRepository";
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
  UpdateOneParams,
} from "./types/db-types";

export type PostCommitTask = () => Promise<void>;

class BaseService<T extends Document> {
  protected repository: BaseRepository<T>;

  constructor(repository: BaseRepository<T>) {
    this.repository = repository;
  }

  create = async (data: Partial<Document>, session?: ClientSession) => {
    return this.repository.create(data as any, session);
  };

  findById = async ({ id, options }: FindByIdParams<T>) => {
    return this.repository.findById({ id, options });
  };

  findOne = async ({ filter, options }: FindOneParams<T>) => {
    return this.repository.findOne({ filter, options });
  };

  deleteById = async ({ id, session }: DeleteByIdParams<T>) => {
    return this.repository.deleteById({ id, session });
  };

  deleteMany = async ({ filter, session }: DeleteManyParams<T>) => {
    return this.repository.deleteMany({ filter, session });
  };

  countDoc = async ({
    filter = {},
    session,
    includeDeleted = false,
  }: CountDocParams<T>) => {
    return this.repository.countDoc({ filter, session, includeDeleted });
  };

  findOrCreate = async ({
    filter,
    update,
    session,
  }: FindOneAndUpdateParams<T>) => {
    return this.repository.findOrCreate({ filter, update, session });
  };

  findByIdAndUpdate = async ({
    id,
    update,
    options,
  }: FindByIdAndUpdateParams<T>) => {
    return this.repository.findByIdAndUpdate({ id, update, options });
  };

  updateMany = async (
    filter: FilterQuery<Document>,
    update: UpdateQuery<Document>,
    session?: ClientSession
  ) => {
    return this.repository.updateMany(filter, update, session);
  };

  async findPaginatedData({
    filter = {},
    pageIndex = 0,
    pageSize = 10,
    sort = { createdAt: -1 },
    options = {},
  }: FindPaginatedDataParams<T>) {
    return this.repository.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort,
      options,
    });
  }

  async findAllDataInCollection({
    filter,
    options,
  }: FindAllDataInCollectionParams<T>) {
    return this.repository.findAllDataInCollection({ filter, options });
  }

  async bulkWrite({ operations, options }: BulkWriteParams<T>) {
    return this.repository.bulkWrite({ operations, options });
  }

  async updateOne({ filter, update, options }: UpdateOneParams<T>) {
    return this.repository.updateOne({ filter, update, options });
  }

  async withTransaction<R>(
    fn: (
      session: ClientSession,
      registerPostCommit: (task: PostCommitTask) => void
    ) => Promise<R>
  ): Promise<R> {
    const session = await mongoose.startSession();
    const postCommitTasks: PostCommitTask[] = [];

    const registerPostCommit = (task: PostCommitTask) => {
      if (typeof task !== "function") {
        throw new Error(
          "post-commit task must be a function returning Promise<void>"
        );
      }
      postCommitTasks.push(task);
    };

    try {
      const result = await session.withTransaction(async () => {
        return await fn(session, registerPostCommit);
      });

      for (const task of postCommitTasks) {
        try {
          await task();
        } catch (err: any) {
          // Log and continue — post-commit failures shouldn't roll back the already committed DB changes.
          // Replace with your logger
          logger.error(
            "Post-commit task failed: %s",
            (err as Error)?.message ?? err
          );
        }
      }

      return result as R;
    } finally {
      try {
        session.endSession();
      } catch (err: any) {
        logger.warn(
          "Failed to end session cleanly: %s",
          (err as Error)?.message ?? err
        );
      }
    }
  }
}

export default BaseService;
