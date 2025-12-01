import { BAD_REQUEST, CREATED, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import DeliveryArea from "../models/delivery-area.model";
import { DeliveryAreaSchema } from "../user.schema";

export const getAllDeliveryAreaController = catchErrors(async (req, res) => {
  const get_area = await DeliveryArea.find();
  appAssert(get_area, BAD_REQUEST, "Failed to get all of the delivery area.");

  return res.status(OK).json(get_area);
});

export const createDeliveryAreaController = catchErrors(async (req, res) => {
  const request_body = DeliveryAreaSchema.parse(req.body);

  const create_area = await DeliveryArea.create(request_body);

  return res.status(CREATED).json(create_area);
});
