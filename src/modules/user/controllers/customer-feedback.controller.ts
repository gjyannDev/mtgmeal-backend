import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import CustomerFeedbackService from "../services/customer-feedback.services";
import {
  CreateCustomerFeedbackSchema,
  GetAllCustomerFeedbackQuerySchema,
  UpdateCustomerFeedbackSchema,
} from "../user-feedback.schema";

export default class CustomerFeedbackController {
  constructor(
    private readonly customerFeedbackService: CustomerFeedbackService,
  ) {}

  createFeedbackController = catchErrors(async (req, res) => {
    const body = CreateCustomerFeedbackSchema.parse(req.body);

    const feedback = await this.customerFeedbackService.createFeedback(body);
    appAssert(feedback, BAD_REQUEST, "Failed to create feedback");

    return response.created(res, feedback, "Feedback submitted successfully");
  });

  getAllFeedbacksController = catchErrors(async (req, res) => {
    const query = GetAllCustomerFeedbackQuerySchema.parse(req.query);

    const result = await this.customerFeedbackService.getAllFeedbacks(query);

    return response.ok(res, result);
  });

  getFeedbackByIdController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };

    const feedback = await this.customerFeedbackService.getFeedbackById(id);
    appAssert(feedback, NOT_FOUND, "Feedback not found");

    return response.ok(res, feedback);
  });

  updateFeedbackStatusController = catchErrors(async (req, res) => {
    const { id } = req.params as { id: string };
    const { status } = UpdateCustomerFeedbackSchema.parse(req.body);

    const feedback = await this.customerFeedbackService.updateFeedbackStatus(
      id,
      status,
    );
    appAssert(feedback, NOT_FOUND, "Feedback not found");

    return response.ok(res, feedback, "Feedback status updated successfully");
  });

  getCustomerStatsController = catchErrors(async (req, res) => {
    const stats = await this.customerFeedbackService.getCustomerStats();

    return response.ok(res, stats);
  });
}
