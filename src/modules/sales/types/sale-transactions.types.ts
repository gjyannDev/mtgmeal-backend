export interface ISaleTransaction extends Document {
  paymentIntentId: string;
  amount: number;
  currency: string;
  status: string;
  customerEmail: string | null;
  paymentMethodTypes: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleTransactionsResponse {
  transaction: ISaleTransaction | null;
  created: boolean;
}
