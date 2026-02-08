"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const weekly_menu_model_1 = __importDefault(require("../../../modules/meal-plans/models/weekly.menu.model"));
class WeeklyMenuRepository extends BaseRepository_1.default {
    constructor(model = weekly_menu_model_1.default) {
        super(model);
        this.createWeeklyMenu = async ({ filter, update, session, }) => {
            return await this.findOrCreate({ filter, update, session });
        };
    }
}
exports.default = WeeklyMenuRepository;
