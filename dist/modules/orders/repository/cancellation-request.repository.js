"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseRepository_1 = __importDefault(require("../../../shared/BaseRepository"));
const cancellation_request_model_1 = __importDefault(require("../models/cancellation-request.model"));
class CancellationRequestRepository extends BaseRepository_1.default {
    constructor(model = cancellation_request_model_1.default) {
        super(model);
    }
}
exports.default = CancellationRequestRepository;
