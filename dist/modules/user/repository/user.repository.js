"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const user_model_1 = __importDefault(require("../models/user.model"));
class UserRepository extends BaseRepository_1.default {
    constructor(model = user_model_1.default) {
        super(model);
    }
}
exports.default = UserRepository;
