export type PaymentLineItems = {
  currency: string;
  amount: number;
  name: string;
  quantity: number;
  description: string;
};

export type PaymentAddress = {
  city: string;
  country: string;
  line1: string;
  line2: string;
  postal_code: string;
  state: string;
};

export type PaymentBilling = {
  address: PaymentAddress;
  email: string;
  name: string;
  phone?: string;
};

export type CreateSessionType = {
  billing: PaymentBilling;
  lineItems: PaymentLineItems[];
};

export type PayMongoWebhook = {
  data: {
    id: string;
    type: string;
    attributes: {
      type: string; // e.g., "checkout_session.paid"
      data: {
        id: string;
        type: string;
        attributes: {
          id: string; // session ID
          amount: number;
          metadata: { orderId: string; userId: string };
        };
      };
    };
  };
};

export type AgendaJobParams = {
  paymentId: string;
};
