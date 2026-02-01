import { BAD_REQUEST, CREATED, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { CreateSessionSchema } from "../payment.schema";
import {
  createPaymongoCheckoutSessionService,
  createPaymongoRefundService,
} from "../services/payment.services";

export const createCheckoutSessionController = catchErrors(async (req, res) => {
  const request_data = CreateSessionSchema.parse(req.body);

  const checkout_session_result =
    await createPaymongoCheckoutSessionService(request_data);
  appAssert(
    checkout_session_result,
    BAD_REQUEST,
    "Checkout Session Not Created",
  );

  return res.status(CREATED).json(checkout_session_result);
});

export const createPaymongoRefundController = catchErrors(async (req, res) => {
  const request_data = req.body;

  const refund_result = await createPaymongoRefundService(request_data);
  appAssert(refund_result, BAD_REQUEST, "Refund unsuccessfull");

  return res.status(CREATED).json(refund_result);
});
