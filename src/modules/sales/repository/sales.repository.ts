import SaleTransactions from "../models/sale-transactions.model";
import { SaleTransactionsResponse } from "../types/sales.types";

export async function SaveSaleTransaction(
  data: any
): Promise<SaleTransactionsResponse> {
  const session = data.sessionData;
  const intent = session.payment_intent;
  const paymentIntentId = intent.id;

  const selectedMealPlan = session.line_items[0].name;

  const filter = { paymentIntentId: paymentIntentId };
  const update = {
    $set: {
      status: intent.attributes.status,
      amount: intent.attributes.amount,
      currency: intent.attributes.currency,
      customerEmail: session.billing?.email ?? null,
      customerName: session.billing?.name ?? null,
      paymentMethodTypes: session.payment_method_types ?? [],
      paymentMethodUsed: session.payment_method_used ?? null,
      mealPlanName: selectedMealPlan,
    },
    $setOnInsert: { paymentIntentId: paymentIntentId },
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

export async function getAllSalesTransactions() {
  return await SaleTransactions.find({})
    .select(
      "ammount currency createdAt customerEmail paymentMethodUsed status updatedAt mealPlanName customerName"
    )
    .lean();
}
