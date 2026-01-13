import appAssert from "@/utils/appAssert.utils";
import { NOT_FOUND, OK } from "../../../constants/httpStatusCode";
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
    const { kitchenDate, deliveryArea, deliveryWindow } = filter ?? {};

    if (!kitchenDate) {
      return res.status(OK).json({
        rows: [],
        totalCount: 0,
      });
    }
    appAssert(!deliveryArea, NOT_FOUND, "Delivery area not found");
    appAssert(!deliveryWindow, NOT_FOUND, "Delivery window not found");

    const { ordersData, aggregatedIngredientsData } =
      await this.orderService.getTableOrdersData({
        kitchenDate,
        deliveryArea,
        deliveryWindow,
        pageIndex,
        pageSize,
      });

    return response.ok(res, { ordersData, aggregatedIngredientsData });
  });

  getAllCustomerSubscriptionsController = catchErrors(async (req, res) => {
    const { userId } = req.params;
    appAssert(userId, NOT_FOUND, "User ID is Missing.");

    const { subscriptions } =
      await this.orderService.getAllCustomerSubscriptions(userId);

    return response.ok(res, subscriptions);
  });

  getOrdersSubscriptionController = catchErrors(async (req, res) => {
    const { subscriptionId } = req.params;
    appAssert(subscriptionId, NOT_FOUND, "Subscription ID is Missing.");

    const { orders } = await this.orderService.getOrdersSubscription(
      subscriptionId
    );

    return response.ok(res, orders);
  });
}
