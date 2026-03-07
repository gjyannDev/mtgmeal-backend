"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ai_recommendation_controller_1 = __importDefault(require("../controllers/ai-recommendation.controller"));
const ai_recommendation_services_1 = __importDefault(require("../services/ai-recommendation.services"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const ai_recommendation_schema_1 = require("../ai-recommendation.schema");
const aiRecommendationRouter = (0, express_1.Router)();
const aiRecommendationService = new ai_recommendation_services_1.default();
const aiRecommendationController = new ai_recommendation_controller_1.default(aiRecommendationService);
// All routes require authentication
aiRecommendationRouter.use(authenticate_middleware_1.default);
// Save health profile only
aiRecommendationRouter.post("/health-profile", (0, validate_request_middleware_1.validateRequest)({ body: ai_recommendation_schema_1.saveHealthProfileSchema }), aiRecommendationController.saveHealthProfileController);
// Generate recommendation only (assumes health profile already saved)
aiRecommendationRouter.post("/generate", (0, validate_request_middleware_1.validateRequest)({ body: ai_recommendation_schema_1.generateRecommendationSchema }), aiRecommendationController.generateRecommendationController);
// Save profile and generate recommendation in one call (for onboarding)
aiRecommendationRouter.post("/onboarding", (0, validate_request_middleware_1.validateRequest)({ body: ai_recommendation_schema_1.saveHealthProfileSchema }), aiRecommendationController.saveProfileAndGenerateRecommendationController);
// Get health profile
aiRecommendationRouter.get("/health-profile", aiRecommendationController.getHealthProfileController);
// Get recommendation history
aiRecommendationRouter.get("/history", aiRecommendationController.getRecommendationHistoryController);
// Get latest recommendation
aiRecommendationRouter.get("/latest", aiRecommendationController.getLatestRecommendationController);
exports.default = aiRecommendationRouter;
