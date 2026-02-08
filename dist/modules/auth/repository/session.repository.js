"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const session_model_1 = __importDefault(require("../models/session.model"));
class SessionRepository extends BaseRepository_1.default {
    constructor(model = session_model_1.default) {
        super(model);
    }
    async createSession(data, session) {
        return this.create(data);
    }
}
exports.default = SessionRepository;
