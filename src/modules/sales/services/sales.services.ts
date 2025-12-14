import { ClientSession } from "mongoose";
import BaseService from "../../../shared/BaseService";
import { SalesRepository } from "../repository/sales.repository";
import {
  ISaleTransactionDocument,
  SaleTransactionsResponse,
  SaveSaleTransaction,
} from "../types/sales.types";

export default class SalesService {
  private readonly userBaseService = new BaseService<ISaleTransactionDocument>(
    new SalesRepository()
  );

  constructor(private readonly salesRepository = new SalesRepository()) {}

  SaveSaleTransactionService = async ({
    checkoutData,
    paymentEventId,
    session,
  }: SaveSaleTransaction): Promise<SaleTransactionsResponse> => {
    const intent = checkoutData.payment_intent;
    const paymentIntentId = intent.id;

    const filter = { paymentIntentId: paymentIntentId };
    const update = {
      $set: {
        userId: checkoutData.metadata.userId,
        status: intent.attributes.status,
        amount: intent.attributes.amount,
        currency: intent.attributes.currency,
        customerEmail: checkoutData.billing?.email ?? null,
        customerName: checkoutData.billing?.name ?? null,
        paymentMethodTypes: checkoutData.payment_method_types ?? [],
        paymentMethodUsed: checkoutData.payment_method_used ?? null,
        mealPlanName: checkoutData.metadata.mealPlanName,
        metadata: {
          unitPrice: checkoutData.metadata.unitPrice,
          mealsPerDay: checkoutData.metadata.mealsPerDay,
          calories: checkoutData.metadata.calories,
          quantity: checkoutData.metadata.quantity,
          days: checkoutData.metadata.days,
          deliveryWindow: checkoutData.metadata.deliveryWindow,
          deliveryType: checkoutData.metadata.deliveryType,
          label: checkoutData.metadata.label,
          startDate: checkoutData.metadata.startDate,
          address: {
            city: checkoutData.billing?.address.city,
            country: checkoutData.billing?.address.country,
            line1: checkoutData.billing?.address.line1,
            line2: checkoutData.billing?.address.line2,
            postal_code: checkoutData.billing?.address.postal_code,
            state: checkoutData.billing?.address.state,
          },
        },
      },
      $setOnInsert: {
        paymentIntentId: paymentIntentId,
        paymentEventId: paymentEventId,
        transactionDate: new Date().toISOString().split("T")[0],
      },
    };

    const doc = await this.salesRepository.updateOrCreateTransaction(
      filter,
      update,
      session
    );

    const created = doc
      ? doc.createdAt.getTime() === doc.updatedAt.getTime()
      : false;

    return { transaction: doc, created };
  };

  getTableSalesTransactionData = async (
    filter: Record<string, any>,
    pageIndex = 0,
    pageSize = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 },
    options?: {
      select?: string | string[] | Record<string, 0 | 1>;
      populate?: any;
      session?: ClientSession;
      lean?: boolean;
    }
  ) => {
    return this.userBaseService.findPaginatedData(
      filter,
      pageIndex,
      pageSize,
      sort,
      options
    );
  };
}
