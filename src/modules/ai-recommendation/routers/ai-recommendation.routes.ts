import { Router } from "express";
import AIRecommendationController from "../controllers/ai-recommendation.controller";
import AIRecommendationService from "../services/ai-recommendation.services";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import authenticate from "../../../middleware/authenticate.middleware";
import {
  saveHealthProfileSchema,
  generateRecommendationSchema,
} from "../ai-recommendation.schema";

const aiRecommendationRouter = Router();

const aiRecommendationService = new AIRecommendationService();
const aiRecommendationController = new AIRecommendationController(
  aiRecommendationService,
);

// All routes require authentication
aiRecommendationRouter.use(authenticate);

// Save health profile only
aiRecommendationRouter.post(
  "/health-profile",
  validateRequest({ body: saveHealthProfileSchema }),
  aiRecommendationController.saveHealthProfileController,
);

// Generate recommendation only (assumes health profile already saved)
aiRecommendationRouter.post(
  "/generate",
  validateRequest({ body: generateRecommendationSchema }),
  aiRecommendationController.generateRecommendationController,
);

// Save profile and generate recommendation in one call (for onboarding)
aiRecommendationRouter.post(
  "/onboarding",
  validateRequest({ body: saveHealthProfileSchema }),
  aiRecommendationController.saveProfileAndGenerateRecommendationController,
);

// Get health profile
aiRecommendationRouter.get(
  "/health-profile",
  aiRecommendationController.getHealthProfileController,
);

// Get recommendation history
aiRecommendationRouter.get(
  "/history",
  aiRecommendationController.getRecommendationHistoryController,
);

// Get latest recommendation
aiRecommendationRouter.get(
  "/latest",
  aiRecommendationController.getLatestRecommendationController,
);

export default aiRecommendationRouter;
