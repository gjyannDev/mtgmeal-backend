"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
class AIRecommendationController {
    constructor(aiRecommendationService) {
        this.aiRecommendationService = aiRecommendationService;
        this.saveHealthProfileController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const { healthProfile } = req.body;
            const user = await this.aiRecommendationService.saveHealthProfile({
                userId,
                healthProfile,
            });
            return response_utils_1.default.ok(res, user, "Health profile saved successfully");
        });
        this.generateRecommendationController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const { healthProfile } = req.body;
            const recommendation = await this.aiRecommendationService.generateRecommendation({
                userId,
                healthProfile,
            });
            return response_utils_1.default.ok(res, recommendation, "Meal plan recommendation generated successfully");
        });
        this.saveProfileAndGenerateRecommendationController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const { healthProfile } = req.body;
            // Save health profile first
            await this.aiRecommendationService.saveHealthProfile({
                userId,
                healthProfile,
            });
            // Then generate recommendation
            const recommendation = await this.aiRecommendationService.generateRecommendation({
                userId,
                healthProfile,
            });
            return response_utils_1.default.ok(res, recommendation, "Profile saved and recommendation generated successfully");
        });
        this.getHealthProfileController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const healthProfile = await this.aiRecommendationService.getHealthProfile(userId);
            return response_utils_1.default.ok(res, healthProfile, "Health profile retrieved successfully");
        });
        this.getRecommendationHistoryController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const history = await this.aiRecommendationService.getRecommendationHistory(userId);
            return response_utils_1.default.ok(res, history, "Recommendation history retrieved successfully");
        });
        this.getLatestRecommendationController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "User not authenticated");
            const recommendation = await this.aiRecommendationService.getLatestRecommendation(userId);
            return response_utils_1.default.ok(res, recommendation, "Latest recommendation retrieved successfully");
        });
    }
}
exports.default = AIRecommendationController;
