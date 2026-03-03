export type VerifyEmailProps = {
  customerName: string;
  verificationUrl: string;
};

export type VerifyOTPEmailProps = {
  customerName: string;
  otpCode: string;
};

export type PasswordResetProps = {
  customerName: string;
  resetUrl: string;
};

export type SubscriptionEndingReminderProps = {
  customerName: string;
  subscriptionType: string;
  endDate: string;
  daysRemaining: number;
  renewUrl: string;
};

export type CancellationApprovedProps = {
  customerName: string;
  subscriptionType: string;
  refundAmount: number;
  refundDays: number;
  endDate: string;
};

export type CancellationRejectedProps = {
  customerName: string;
  subscriptionType: string;
  reason: string;
  contactUrl: string;
};

export type WelcomeSubscriptionProps = {
  customerName: string;
  subscriptionType: string;
  startDate: string;
  endDate: string;
  deliveryWindow: string;
  mealsPerDay: number;
};

export type OrderDeliveredProps = {
  customerName: string;
  orderNumber: string;
  deliveryDate: string;
  meals: string[];
};

export type PaymentFailedProps = {
  customerName: string;
  failedMessage: string;
  amount?: number;
  currency?: string;
};
