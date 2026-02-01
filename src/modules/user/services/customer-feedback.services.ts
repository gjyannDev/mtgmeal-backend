import BaseService from "@/shared/BaseService";
import CustomerFeedbackRepository from "../repository/customer-feedback.repository";
import UserRepository from "../repository/user.repository";
import {
  CustomerStatsResponse,
  FeedbackStatus,
  ICustomerFeedbackDocument,
} from "../types/customer-feedback.types";
import { CreateCustomerFeedbackSchema } from "../user-feedback.schema";
import { z } from "zod";
import mongoose from "mongoose";
import SubscriptionRepository from "@/modules/orders/repository/subscription.repository";
import { SubscriptionStatus } from "@/modules/orders/types/orders.types";

export default class CustomerFeedbackService {
  private readonly feedbackCrud: BaseService<ICustomerFeedbackDocument>;

  constructor(
    private readonly feedbackRepository: CustomerFeedbackRepository,
    private readonly userRepository: UserRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {
    this.feedbackCrud = new BaseService<ICustomerFeedbackDocument>(
      feedbackRepository,
    );
  }

  createFeedback = async (
    data: z.infer<typeof CreateCustomerFeedbackSchema>,
  ) => {
    const payload: any = {
      customerName: data.customerName,
      email: data.email,
      category: data.category,
      message: data.message,
      status: FeedbackStatus.New,
    };

    if (data.userId) {
      // convert string userId to ObjectId
      payload.userId = new mongoose.Types.ObjectId(data.userId);
    }

    return this.feedbackRepository.create(
      payload as Partial<ICustomerFeedbackDocument>,
    );
  };

  getAllFeedbacks = async (params: {
    status?: FeedbackStatus;
    category?: string;
    pageIndex: number;
    pageSize: number;
  }) => {
    const { status, category, pageIndex, pageSize } = params;
    const filter: any = {};

    if (status) {
      filter.status = status;
    }

    if (category) {
      filter.category = category;
    }

    return this.feedbackCrud.findPaginatedData({
      filter,
      pageIndex,
      pageSize,
      sort: { createdAt: -1 },
      options: { lean: true },
    });
  };

  getFeedbackById = async (id: string) => {
    return this.feedbackRepository.findById({ id });
  };

  updateFeedbackStatus = async (id: string, status: FeedbackStatus) => {
    return this.feedbackRepository.updateById({
      id,
      update: { status },
      options: { lean: true },
    });
  };

  getCustomerStats = async (): Promise<CustomerStatsResponse> => {
    const [totalCustomers, activeSubscriptions, totalFeedbacks] =
      await Promise.all([
        this.userRepository.countDoc({ filter: { role: "customer" } }),
        this.subscriptionRepository.countDoc({
          filter: { subscriptionStatus: SubscriptionStatus.Active },
        }),
        this.feedbackRepository.countDoc({ filter: {} }),
      ]);

    return {
      totalCustomers,
      activeSubscriptions,
      totalFeedbacks,
    };
  };
}
