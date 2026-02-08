"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const rider_profile_model_1 = __importDefault(require("../models/rider-profile.model"));
class RiderProfileRepository extends BaseRepository_1.default {
    constructor(model = rider_profile_model_1.default) {
        super(model);
    }
    /**
     * Find one rider profile and update
     */
    async findOneAndUpdate({ filter, update, options, }) {
        return this.model.findOneAndUpdate(filter, update, {
            new: true,
            ...options,
        });
    }
}
exports.default = RiderProfileRepository;
