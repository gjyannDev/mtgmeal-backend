"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const inventory_deduction_run_model_1 = __importDefault(require("../../../modules/inventory/models/inventory.deduction-run.model"));
class InventoryDeductionRepository extends BaseRepository_1.default {
    constructor(model = inventory_deduction_run_model_1.default) {
        super(model);
    }
}
exports.default = InventoryDeductionRepository;
