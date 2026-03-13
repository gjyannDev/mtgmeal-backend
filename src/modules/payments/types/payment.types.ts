import { ClientSession } from "mongoose";
import { MetaDataValueTypes } from "../payment.schema";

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

type PaymentAttributes = any;

type Payment = {
  id: string;
  type: string;
  attributes: PaymentAttributes[];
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

export type PaymentIntent = {
  id: string;
  type: string;
  attributes: {
    amount: number;
    capture_type: string;
    client_key: string;
    currency: string;
    description: string;
    livemode: boolean;
    original_amount: number;
    statement_descriptor: string;
    status: string;
    last_payment_error: any | null;
    payment_method_allowed: string[];
    payments: any[][]; // Can be further typed if you know the structure of the inner objects
    next_action: any | null;
    payment_method_options: {
      card: any[]; // Can refine if card structure is known
    };
    metadata: MetaDataValueTypes;
    setup_future_usage: any | null;
    created_at: number;
    updated_at: number;
  };
};

export type SessionData = {
  billing: PaymentBilling;
  billing_information_fields_editable: string;
  cancel_url: string;
  checkout_url: string;
  client_key: string;
  customer_email: string | null;
  description: string;
  line_items: PaymentLineItems[];
  livemode: boolean;
  merchant: string;
  paid_at: number;
  payments: Payment[];
  payment_intent: PaymentIntent;
  payment_method_types: string[];
  payment_method_used: string;
  reference_number: string | null;
  send_email_receipt: boolean;
  show_description: boolean;
  show_line_items: boolean;
  status: string;
  success_url: string;
  created_at: number;
  updated_at: number;
  metadata: MetaDataValueTypes;
};

export type HandleCheckoutProccessParams = {
  sessionData: SessionData;
  paymentEventId: string;
  paymentId: string;
};

export type FailedPaymentJob = {
  paymentEventId: string;
  paymentId?: string;
  failedCode?: string;
  failedMessage?: string;
  customerEmail?: string;
  customerName?: string;
  amount?: number;
  currency?: string;
  weekStart?: string;
};
