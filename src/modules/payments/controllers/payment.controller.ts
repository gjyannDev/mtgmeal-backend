import { BAD_REQUEST, CREATED, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import { CreateSessionSchema } from "../payment.schema";
import {
  buildCheckoutPricing,
  createPaymongoCheckoutSessionService,
  createPaymongoRefundService,
} from "../services/payment.services";
import AppSettings from "../../user/models/app-settings.model";
import {
  reserveWeeklySlot,
  releaseWeeklySlot,
} from "../../orders/services/weekly-slot.services";
import { logger } from "../../../utils/logs.utils";

export const createCheckoutSessionController = catchErrors(async (req, res) => {
  const request_data = CreateSessionSchema.parse(req.body);
  // The order always belongs to the logged-in user, whatever the client sent
  request_data.metaData.userId = req.userId!.toString();
  const weekStart = request_data.metaData.startDate;

  // Fetch max subscriptions per week from app settings
  const settings = await AppSettings.findOne({}).lean();
  const maxPerWeek =
    settings?.subscriptionSettings?.maxActiveSubscriptionsPerWeek ?? 500;
  const allowNew =
    settings?.subscriptionSettings?.allowNewSubscriptions ?? true;

  appAssert(
    allowNew,
    BAD_REQUEST,
    "New subscriptions are currently not available. Please check back later.",
  );

  // Check prices before reserving, so a rejected request never holds a slot
  const pricing = await buildCheckoutPricing(request_data.metaData);

  // Atomically reserve a slot — rejects if week is full
  const reserved = await reserveWeeklySlot(weekStart, maxPerWeek);
  appAssert(
    reserved,
    BAD_REQUEST,
    `The week of ${weekStart} is fully booked. Please select a different start date.`,
  );

  try {
    const checkout_session_result =
      await createPaymongoCheckoutSessionService(request_data, pricing);
    appAssert(
      checkout_session_result,
      BAD_REQUEST,
      "Checkout Session Not Created",
    );

    return res.status(CREATED).json(checkout_session_result);
  } catch (error) {
    // PayMongo call failed — release the reserved slot
    await releaseWeeklySlot(weekStart);
    logger.error(
      "Released slot for %s after PayMongo session creation failed",
      weekStart,
    );
    throw error;
  }
});

export const createPaymongoRefundController = catchErrors(async (req, res) => {
  const request_data = req.body;

  const refund_result = await createPaymongoRefundService(request_data);
  appAssert(refund_result, BAD_REQUEST, "Refund unsuccessfull");

  return res.status(CREATED).json(refund_result);
});
