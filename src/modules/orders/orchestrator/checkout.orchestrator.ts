import mongoose from "mongoose";
import { logger } from "../../../utils/logs.utils";
import { HandleCheckoutProccessParams } from "../../payments/types/payment.types";
import { SaveSaleTransactionService } from "../../sales/services/sales.services";

export const handleCheckoutProcessPaid = async ({
  sessionData,
  paymentEventId,
}: HandleCheckoutProccessParams) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();
    const { transaction, created } = await SaveSaleTransactionService({
      checkoutData: sessionData,
      paymentEventId,
      session,
    });

    await session.commitTransaction();

    logger.info(
      "Processed job for paymentIntent=%s created=%s",
      transaction?.paymentIntentId,
      created
    );
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};
