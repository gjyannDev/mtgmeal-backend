"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const customer_feedback_model_1 = __importDefault(require("../models/customer-feedback.model"));
class CustomerFeedbackRepository extends BaseRepository_1.default {
    constructor() {
        super(customer_feedback_model_1.default);
    }
}
exports.default = CustomerFeedbackRepository;
