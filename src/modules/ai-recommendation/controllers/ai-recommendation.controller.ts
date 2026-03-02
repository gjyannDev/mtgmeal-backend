import { UNAUTHORIZED } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import response from "../../../utils/response.utils";
import AIRecommendationService from "../services/ai-recommendation.services";

export default class AIRecommendationController {
  constructor(
    private readonly aiRecommendationService: AIRecommendationService,
  ) {}

  saveHealthProfileController = catchErrors(async (req, res) => {
    const userId = req.userId;
    appAssert(userId, UNAUTHORIZED, "User not authenticated");
    const { healthProfile } = req.body;

    const user = await this.aiRecommendationService.saveHealthProfile({
      userId,
      healthProfile,
    });

    return response.ok(res, user, "Health profile saved successfully");
  });

  generateRecommendationController = catchErrors(async (req, res) => {
    const userId = req.userId;
    appAssert(userId, UNAUTHORIZED, "User not authenticated");
    const { healthProfile } = req.body;

    const recommendation =
      await this.aiRecommendationService.generateRecommendation({
        userId,
        healthProfile,
      });

    return response.ok(
      res,
      recommendation,
      "Meal plan recommendation generated successfully",
    );
  });

  saveProfileAndGenerateRecommendationController = catchErrors(
    async (req, res) => {
      const userId = req.userId;
      appAssert(userId, UNAUTHORIZED, "User not authenticated");
      const { healthProfile } = req.body;

      // Save health profile first
      await this.aiRecommendationService.saveHealthProfile({
        userId,
        healthProfile,
      });

      // Then generate recommendation
      const recommendation =
        await this.aiRecommendationService.generateRecommendation({
          userId,
          healthProfile,
        });

      return response.ok(
        res,
        recommendation,
        "Profile saved and recommendation generated successfully",
      );
    },
  );

  getHealthProfileController = catchErrors(async (req, res) => {
    const userId = req.userId;
    appAssert(userId, UNAUTHORIZED, "User not authenticated");

    const healthProfile =
      await this.aiRecommendationService.getHealthProfile(userId);

    return response.ok(
      res,
      healthProfile,
      "Health profile retrieved successfully",
    );
  });

  getRecommendationHistoryController = catchErrors(async (req, res) => {
    const userId = req.userId;
    appAssert(userId, UNAUTHORIZED, "User not authenticated");

    const history =
      await this.aiRecommendationService.getRecommendationHistory(userId);

    return response.ok(
      res,
      history,
      "Recommendation history retrieved successfully",
    );
  });

  getLatestRecommendationController = catchErrors(async (req, res) => {
    const userId = req.userId;
    appAssert(userId, UNAUTHORIZED, "User not authenticated");

    const recommendation =
      await this.aiRecommendationService.getLatestRecommendation(userId);

    return response.ok(
      res,
      recommendation,
      "Latest recommendation retrieved successfully",
    );
  });
}
