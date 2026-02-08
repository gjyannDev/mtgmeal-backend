"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const items_model_1 = __importDefault(require("../models/items.model"));
class ItemRepository extends BaseRepository_1.default {
    constructor(model = items_model_1.default) {
        super(model);
        this.isItemExisting = async (filter) => {
            return this.findOne({ filter });
        };
        this.createItem = async (data, session) => {
            return this.create(data, session);
        };
    }
}
exports.default = ItemRepository;
