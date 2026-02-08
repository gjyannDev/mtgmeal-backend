"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const delivery_label_model_1 = __importDefault(require("../models/delivery-label.model"));
class DeliveryLabelRepository extends BaseRepository_1.default {
    constructor() {
        super(delivery_label_model_1.default);
    }
}
exports.default = DeliveryLabelRepository;
