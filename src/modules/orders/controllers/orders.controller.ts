import appAssert from "@/utils/appAssert.utils";
import { FORBIDDEN, NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import { UserRole } from "@/modules/user/types/user.types";
import catchErrors from "../../../utils/catchError.utils";
import OrderService from "../services/orders.services";
import response from "@/utils/response.utils";
import { PaginatedDKVQuerySchema } from "@/modules/orders/order.schema";

export default class OrderController {
  constructor(private readonly orderService: OrderService) {}

  getDKVOrdersTableDataController = catchErrors(async (req, res) => {
    const result = PaginatedDKVQuerySchema.safeParse(req.query);

    appAssert(result.success, NOT_FOUND, "Result failed.");

    const { pageIndex, pageSize, filter, sort } = result.data;
    const { kitchenDate, deliveryArea, deliveryWindow, customerNotes } =
      filter ?? {};

    if (!kitchenDate) {
      return res.status(OK).json({
        rows: [],
        totalCount: 0,
      });
    }

    const { ordersData, aggregatedIngredientsData } =
      await this.orderService.getTableOrdersData({
        kitchenDate,
        deliveryArea,
        deliveryWindow,
        customerNotes,
        pageIndex,
        pageSize,
      });

    return response.ok(res, { ordersData, aggregatedIngredientsData });
  });

  getAllCustomerSubscriptionsController = catchErrors(async (req, res) => {
    const { userId } = req.params as { userId: string };
    appAssert(userId, NOT_FOUND, "User ID is Missing.");
    // Staff can view any customer, customers only themselves
    appAssert(
      req.role !== UserRole.Customer || req.userId?.toString() === userId,
      FORBIDDEN,
      "Forbidden: insufficient permissions",
    );

    const { subscriptions } =
      await this.orderService.getAllCustomerSubscriptions(userId);

    return response.ok(res, subscriptions);
  });

  getOrdersSubscriptionController = catchErrors(async (req, res) => {
    const { subscriptionId } = req.params as { subscriptionId: string };
    appAssert(subscriptionId, NOT_FOUND, "Subscription ID is Missing.");

    // Customers can only view orders of their own subscriptions
    const { orders } = await this.orderService.getOrdersSubscription(
      subscriptionId,
      req.role === UserRole.Customer ? req.userId!.toString() : undefined,
    );

    return response.ok(res, orders);
  });

  cancelSubscriptionController = catchErrors(async (req, res) => {
    const { subscriptionId } = req.params as { subscriptionId: string };
    appAssert(subscriptionId, NOT_FOUND, "Subscription ID is Missing.");

    const subscription =
      await this.orderService.cancelSubscription(subscriptionId);

    return response.ok(
      res,
      subscription,
      "Subscription cancelled successfully",
    );
  });

  getActiveSubscriptionCountsByWeekController = catchErrors(
    async (_req, res) => {
      const counts =
        await this.orderService.getActiveSubscriptionCountsByWeek();
      return response.ok(res, counts);
    },
  );

  getAllSubscriptionsWithUsersController = catchErrors(async (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string | undefined;
    const mealPlanName = req.query.mealPlanName as string | undefined;
    const subscriptionStatus = req.query.subscriptionStatus as
      | string
      | undefined;

    const result = await this.orderService.getAllSubscriptionsWithUsers({
      page,
      limit,
      search,
      mealPlanName,
      subscriptionStatus,
    });

    return response.ok(res, result);
  });
}
