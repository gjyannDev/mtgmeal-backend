"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const user_feedback_schema_1 = require("../user-feedback.schema");
class CustomerFeedbackController {
    constructor(customerFeedbackService) {
        this.customerFeedbackService = customerFeedbackService;
        this.createFeedbackController = (0, catchError_utils_1.default)(async (req, res) => {
            const body = user_feedback_schema_1.CreateCustomerFeedbackSchema.parse(req.body);
            const feedback = await this.customerFeedbackService.createFeedback(body);
            (0, appAssert_utils_1.default)(feedback, httpStatusCode_1.BAD_REQUEST, "Failed to create feedback");
            return response_utils_1.default.created(res, feedback, "Feedback submitted successfully");
        });
        this.getAllFeedbacksController = (0, catchError_utils_1.default)(async (req, res) => {
            const query = user_feedback_schema_1.GetAllCustomerFeedbackQuerySchema.parse(req.query);
            const result = await this.customerFeedbackService.getAllFeedbacks(query);
            return response_utils_1.default.ok(res, result);
        });
        this.getFeedbackByIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const feedback = await this.customerFeedbackService.getFeedbackById(id);
            (0, appAssert_utils_1.default)(feedback, httpStatusCode_1.NOT_FOUND, "Feedback not found");
            return response_utils_1.default.ok(res, feedback);
        });
        this.updateFeedbackStatusController = (0, catchError_utils_1.default)(async (req, res) => {
            const { id } = req.params;
            const { status } = user_feedback_schema_1.UpdateCustomerFeedbackSchema.parse(req.body);
            const feedback = await this.customerFeedbackService.updateFeedbackStatus(id, status);
            (0, appAssert_utils_1.default)(feedback, httpStatusCode_1.NOT_FOUND, "Feedback not found");
            return response_utils_1.default.ok(res, feedback, "Feedback status updated successfully");
        });
        this.getCustomerStatsController = (0, catchError_utils_1.default)(async (req, res) => {
            const stats = await this.customerFeedbackService.getCustomerStats();
            return response_utils_1.default.ok(res, stats);
        });
    }
}
exports.default = CustomerFeedbackController;
