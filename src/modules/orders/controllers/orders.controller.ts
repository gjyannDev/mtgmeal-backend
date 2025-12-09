import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { OrderRepository } from "../repository/order.repository";
import { parseEncodedQueryDateToISO } from "../utils/date.orders.utils";

export const getDKVOrdersTableDataController = catchErrors(async (req, res) => {
  const pageIndex = Number(req.query.pageIndex ?? 0);
  const pageSize = Number(req.query.pageSize ?? 10);
  const { startDate, deliveryArea, deliveryWindow } = req.query;

  const query: Record<string, any> = {};

  console.log(startDate);
  console.log(deliveryArea);
  console.log(deliveryWindow);
  console.log(parseEncodedQueryDateToISO(startDate as string));

  if (startDate) {
    query.startDate = parseEncodedQueryDateToISO(startDate as string);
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
