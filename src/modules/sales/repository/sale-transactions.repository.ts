import SaleTransactions from "../models/sale-transactions.model";
import { SaleTransactionsResponse } from "../types/sale-transactions.types";

//TODO: fixed it, some data are not in there because the object is too nested, use immer for that IMMER (library for nested things)
export async function SaveSaleTransaction(
  data: any
): Promise<SaleTransactionsResponse> {
  const session = data.sessionData;
  const intent = session.payment_intent;

  const filter = { paymentIntentId: intent.id };
  const update = {
    $set: {
      status: intent.attributes.status,
      amount: intent.attributes.amount,
      currency: intent.attributes.currency,
      customerEmail: session.billing?.email ?? null,
      paymentMethodTypes: session.payment_method_types ?? [],
    },
    $setOnInsert: { paymentIntentId: intent.id },
  };

  const doc = await SaleTransactions.findOneAndUpdate(filter, update, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  }).exec();

  const created = doc
    ? doc.createdAt.getTime() === doc.updatedAt.getTime()
    : false;

  return { transaction: doc, created };
}

export async function findTransactionByPaymentId(paymentId: string) {
  return await SaleTransactions.findOne({ paymentIntentId: paymentId }).exec();
}
