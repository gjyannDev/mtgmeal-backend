import mongoose, { ClientSession, Document, FilterQuery } from "mongoose";
import { logger } from "../utils/logs.utils";
import BaseRepository from "./BaseRepository";

export type PostCommitTask = () => Promise<void>;

class BaseService<T extends Document> {
  protected repository: BaseRepository<T>;

  constructor(repository: BaseRepository<T>) {
    this.repository = repository;
  }

  async create(data: Partial<Document>, session?: ClientSession) {
    return this.repository.create(data as any, session);
  }

  async findById(id: string) {
    return this.repository.findById(id);
  }

  async findOne(filter: FilterQuery<Document>) {
    return this.repository.findOne(filter);
  }

  async deleteById(id: string, session?: ClientSession) {
    return this.repository.deleteById(id, session);
  }

  async countDoc(filter: FilterQuery<T>, session?: ClientSession) {
    return this.repository.countDoc(filter as any, session);
  }

  async findOrCreate(
    filter: FilterQuery<T>,
    doc: Partial<T>,
    session?: ClientSession
  ) {
    return this.repository.findOrCreate(filter as any, doc as any, session);
  }

  async findPaginated(
    filter: FilterQuery<T> = {} as FilterQuery<T>,
    pageIndex = 0,
    pageSize = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 },
    options?: {
      select?: string | string[] | Record<string, 0 | 1>;
      populate?: any;
      session?: ClientSession;
      lean?: boolean;
    }
  ) {
    return this.repository.findPaginatedData(
      filter,
      pageIndex,
      pageSize,
      sort,
      options
    );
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
