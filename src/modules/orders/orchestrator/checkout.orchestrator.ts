import mongoose from "mongoose";
import { NOT_FOUND } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import { logger } from "../../../utils/logs.utils";
import { HandleCheckoutProccessParams } from "../../payments/types/payment.types";
import { SaveSaleTransactionService } from "../../sales/services/sales.services";
import { CreateSubscriptionService } from "../services/subscription.services";

export const handleCheckoutProcessPaid = async ({
  sessionData,
  paymentEventId,
}: HandleCheckoutProccessParams) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const { transaction: saleTransaction, created } =
      await SaveSaleTransactionService({
        checkoutData: sessionData,
        paymentEventId,
        session,
      });

    appAssert(saleTransaction, NOT_FOUND, "Failed to create sale transaction");

    await CreateSubscriptionService({
      metaData: sessionData.metadata,
      saleTransactionData: saleTransaction,
      session,
    });

    await session.commitTransaction();

    logger.info(
      "Processed job for paymentIntent=%s created=%s",
      saleTransaction?.paymentIntentId,
      created
    );
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};
