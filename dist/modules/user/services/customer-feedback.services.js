"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const customer_feedback_types_1 = require("../types/customer-feedback.types");
const mongoose_1 = __importDefault(require("mongoose"));
const orders_types_1 = require("../../../modules/orders/types/orders.types");
const luxon_1 = require("luxon");
class CustomerFeedbackService {
    constructor(feedbackRepository, userRepository, subscriptionRepository, notificationHandler) {
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.notificationHandler = notificationHandler;
        this.createFeedback = async (data) => {
            const payload = {
                customerName: data.customerName,
                email: data.email,
                category: data.category,
                message: data.message,
                status: customer_feedback_types_1.FeedbackStatus.New,
            };
            if (data.userId) {
                // convert string userId to ObjectId
                payload.userId = new mongoose_1.default.Types.ObjectId(data.userId);
            }
            const feedback = await this.feedbackRepository.create(payload);
            await this.notificationHandler.createCustomerFeedbackNotification({
                customerId: data.userId,
                customerName: data.customerName,
                customerEmail: data.email,
                subject: data.category,
                message: data.message,
                submittedAt: luxon_1.DateTime.now().setZone("Asia/Manila").toISO() ??
                    new Date().toISOString(),
            });
            return feedback;
        };
        this.getAllFeedbacks = async (params) => {
            const { status, category, pageIndex, pageSize } = params;
            const filter = {};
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
        this.getFeedbackById = async (id) => {
            return this.feedbackRepository.findById({ id });
        };
        this.updateFeedbackStatus = async (id, status) => {
            return this.feedbackRepository.updateById({
                id,
                update: { status },
                options: { lean: true },
            });
        };
        this.getCustomerStats = async () => {
            const [totalCustomers, activeSubscriptions, totalFeedbacks] = await Promise.all([
                this.userRepository.countDoc({ filter: { role: "customer" } }),
                this.subscriptionRepository.countDoc({
                    filter: { subscriptionStatus: orders_types_1.SubscriptionStatus.Active },
                }),
                this.feedbackRepository.countDoc({ filter: {} }),
            ]);
            return {
                totalCustomers,
                activeSubscriptions,
                totalFeedbacks,
            };
        };
        this.feedbackCrud = new BaseService_1.default(feedbackRepository);
    }
}
exports.default = CustomerFeedbackService;
