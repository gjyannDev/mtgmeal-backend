import { BAD_REQUEST, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import DeliveryArea from "../models/delivery-area.model";

export const getAllDeliveryAreaController = catchErrors(async (req, res) => {
  const get_area = await DeliveryArea.find();
  appAssert(get_area, BAD_REQUEST, "Failed to get all of the delivery area.");

  return res.status(OK).json(get_area);
});
