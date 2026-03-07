"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const pending_signup_model_1 = __importDefault(require("../models/pending-signup.model"));
class PendingSignupRepository extends BaseRepository_1.default {
    constructor(model = pending_signup_model_1.default) {
        super(model);
    }
    async createPendingSignup(data, session) {
        return this.create(data, session);
    }
}
exports.default = PendingSignupRepository;
