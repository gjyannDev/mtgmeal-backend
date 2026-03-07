"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const order_schema_1 = require("../../../modules/orders/order.schema");
class OrderController {
    constructor(orderService) {
        this.orderService = orderService;
        this.getDKVOrdersTableDataController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = order_schema_1.PaginatedDKVQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.NOT_FOUND, "Result failed.");
            const { pageIndex, pageSize, filter, sort } = result.data;
            const { kitchenDate, deliveryArea, deliveryWindow, customerNotes } = filter ?? {};
            if (!kitchenDate) {
                return res.status(httpStatusCode_1.OK).json({
                    rows: [],
                    totalCount: 0,
                });
            }
            const { ordersData, aggregatedIngredientsData } = await this.orderService.getTableOrdersData({
                kitchenDate,
                deliveryArea,
                deliveryWindow,
                customerNotes,
                pageIndex,
                pageSize,
            });
            return response_utils_1.default.ok(res, { ordersData, aggregatedIngredientsData });
        });
        this.getAllCustomerSubscriptionsController = (0, catchError_utils_1.default)(async (req, res) => {
            const { userId } = req.params;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "User ID is Missing.");
            const { subscriptions } = await this.orderService.getAllCustomerSubscriptions(userId);
            return response_utils_1.default.ok(res, subscriptions);
        });
        this.getOrdersSubscriptionController = (0, catchError_utils_1.default)(async (req, res) => {
            const { subscriptionId } = req.params;
            (0, appAssert_utils_1.default)(subscriptionId, httpStatusCode_1.NOT_FOUND, "Subscription ID is Missing.");
            const { orders } = await this.orderService.getOrdersSubscription(subscriptionId);
            return response_utils_1.default.ok(res, orders);
        });
        this.cancelSubscriptionController = (0, catchError_utils_1.default)(async (req, res) => {
            const { subscriptionId } = req.params;
            (0, appAssert_utils_1.default)(subscriptionId, httpStatusCode_1.NOT_FOUND, "Subscription ID is Missing.");
            const subscription = await this.orderService.cancelSubscription(subscriptionId);
            return response_utils_1.default.ok(res, subscription, "Subscription cancelled successfully");
        });
        this.getActiveSubscriptionCountsByWeekController = (0, catchError_utils_1.default)(async (_req, res) => {
            const counts = await this.orderService.getActiveSubscriptionCountsByWeek();
            return response_utils_1.default.ok(res, counts);
        });
        this.getAllSubscriptionsWithUsersController = (0, catchError_utils_1.default)(async (req, res) => {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const search = req.query.search;
            const mealPlanName = req.query.mealPlanName;
            const subscriptionStatus = req.query.subscriptionStatus;
            const result = await this.orderService.getAllSubscriptionsWithUsers({
                page,
                limit,
                search,
                mealPlanName,
                subscriptionStatus,
            });
            return response_utils_1.default.ok(res, result);
        });
    }
}
exports.default = OrderController;
