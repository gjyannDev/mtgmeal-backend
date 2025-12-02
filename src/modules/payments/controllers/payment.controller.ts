import { BAD_REQUEST, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { CreateSessionSchema } from "../payment.schema";
import { createPaymongoCheckoutSessionService } from "../services/payment.services";

export const createCheckoutSessionController = catchErrors(async (req, res) => {
  const request_data = CreateSessionSchema.parse(req.body);

  const checkout_session_result = await createPaymongoCheckoutSessionService(
    request_data
  );
  appAssert(
    checkout_session_result,
    BAD_REQUEST,
    "Checkout Session Not Created"
  );

  return res.status(OK).json(checkout_session_result);
});
