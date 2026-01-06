import appAssert from "@/utils/appAssert.utils";
import { NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import OrderService from "../services/orders.services";
import { parseEncodedQueryDateToISO } from "../utils/date.orders.utils";
import response from "@/utils/response.utils";

export default class OrderController {
  constructor(private readonly orderService: OrderService) {}

  getDKVOrdersTableDataController = catchErrors(async (req, res) => {
    const pageIndex = Number(req.query.pageIndex ?? 0);
    const pageSize = Number(req.query.pageSize ?? 10);

    const { kitchenDate, deliveryArea, deliveryWindow } = req.query;

    const query: Record<string, any> = {};

    if (!kitchenDate) {
      return res.status(OK).json({
        rows: [],
        totalCount: 0,
      });
    }

    if (kitchenDate) {
      query.kitchenDate = parseEncodedQueryDateToISO(kitchenDate as string);
    }

    if (deliveryArea && typeof deliveryArea === "string") {
      query.deliveryArea = deliveryArea;
    }

    if (deliveryWindow && typeof deliveryWindow === "string") {
      query.deliveryWindow = deliveryWindow;
    }

    const options = {
      select:
        "saleTransactionId mealPlanName orderStatus deliveryType deliveryWindow createdAt updatedAt kitchenDate deliveryDate deliveryArea",
      populate: {
        path: "saleTransactionId",
        select: "customerName",
      },
      lean: true,
    };

    const orders = await this.orderService.getTableOrdersData({
      filter: query,
      pageIndex,
      pageSize,
      sort: { createdAt: 1 },
      options,
    });

    return res.status(OK).json(orders);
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
