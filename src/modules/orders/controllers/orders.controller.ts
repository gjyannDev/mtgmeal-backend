import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { OrderRepository } from "../repository/order.repository";
import { parseEncodedQueryDateToISO } from "../utils/date.orders.utils";

export const getDKVOrdersTableDataController = catchErrors(async (req, res) => {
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

  const orders = await OrderRepository.getDKVOrdersTableData(
    query,
    pageIndex,
    pageSize
  );

  return res.status(OK).json(orders);
});
