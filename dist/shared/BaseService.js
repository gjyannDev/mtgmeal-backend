"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const logs_utils_1 = require("../utils/logs.utils");
class BaseService {
    constructor(repository) {
        this.create = async (data, session) => {
            return this.repository.create(data, session);
        };
        this.findById = async ({ id, options }) => {
            return this.repository.findById({ id, options });
        };
        this.findOne = async ({ filter, options }) => {
            return this.repository.findOne({ filter, options });
        };
        this.deleteById = async ({ id, session }) => {
            return this.repository.deleteById({ id, session });
        };
        this.deleteMany = async ({ filter, session }) => {
            return this.repository.deleteMany({ filter, session });
        };
        this.countDoc = async ({ filter = {}, session, includeDeleted = false, }) => {
            return this.repository.countDoc({ filter, session, includeDeleted });
        };
        this.findOrCreate = async ({ filter, update, session, }) => {
            return this.repository.findOrCreate({ filter, update, session });
        };
        this.findByIdAndUpdate = async ({ id, update, options, }) => {
            return this.repository.findByIdAndUpdate({ id, update, options });
        };
        this.updateMany = async ({ filter, update, options }) => {
            return this.repository.updateMany({ filter, update, options });
        };
        this.repository = repository;
    }
    async findPaginatedData({ filter = {}, pageIndex = 0, pageSize = 10, sort = { createdAt: -1 }, options = {}, }) {
        return this.repository.findPaginatedData({
            filter,
            pageIndex,
            pageSize,
            sort,
            options,
        });
    }
    async findAllDataInCollection({ filter, options, }) {
        return this.repository.findAllDataInCollection({ filter, options });
    }
    async bulkWrite({ operations, options }) {
        return this.repository.bulkWrite({ operations, options });
    }
    async updateOne({ filter, update, options }) {
        return this.repository.updateOne({ filter, update, options });
    }
    async withTransaction(fn) {
        const session = await mongoose_1.default.startSession();
        const postCommitTasks = [];
        const registerPostCommit = (task) => {
            if (typeof task !== "function") {
                throw new Error("post-commit task must be a function returning Promise<void>");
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
                }
                catch (err) {
                    // Log and continue — post-commit failures shouldn't roll back the already committed DB changes.
                    // Replace with your logger
                    logs_utils_1.logger.error("Post-commit task failed: %s", err?.message ?? err);
                }
            }
            return result;
        }
        finally {
            try {
                session.endSession();
            }
            catch (err) {
                logs_utils_1.logger.warn("Failed to end session cleanly: %s", err?.message ?? err);
            }
        }
    }
}
exports.default = BaseService;
