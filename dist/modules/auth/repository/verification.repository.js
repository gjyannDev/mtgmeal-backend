"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const verification_model_1 = __importDefault(require("../models/verification.model"));
class VerificationCodeRepository extends BaseRepository_1.default {
    constructor(model = verification_model_1.default) {
        super(model);
    }
    async createVerificationCode(data, session) {
        return this.create(data, session);
    }
}
exports.default = VerificationCodeRepository;
