import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { PaymentFailedProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

const formatAmount = (amount?: number, currency?: string) => {
  if (amount == null) return null;
  // PayMongo amounts are in centavos
  const value = (amount / 100).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const symbol = currency?.toUpperCase() === "USD" ? "$" : "₱";
  return `${symbol}${value}`;
};

export const PaymentFailedTemplate = ({
  customerName,
  failedMessage,
  amount,
  currency,
}: PaymentFailedProps) => (
  <Html>
    <Head />
    <Preview>Your payment could not be processed</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Payment Failed</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          Unfortunately, we were unable to process your recent payment. Please
          review the details below and try again.
        </Text>
        <Section style={infoBox}>
          <Text style={infoTitle}>Payment Details</Text>
          {amount != null && (
            <Text style={infoText}>
              <strong>Amount:</strong> {formatAmount(amount, currency)}
            </Text>
          )}
          <Text style={infoText}>
            <strong>Reason:</strong> {failedMessage}
          </Text>
        </Section>
        <Text style={paragraph}>
          This could happen due to insufficient funds, an expired card, or a
          temporary issue with your payment provider. Please try the following:
        </Text>
        <Section style={stepsBox}>
          <Text style={stepText}>
            1. Verify your payment method has sufficient funds
          </Text>
          <Text style={stepText}>
            2. Check that your card details are up to date
          </Text>
          <Text style={stepText}>
            3. Try again using a different payment method
          </Text>
        </Section>
        <Text style={paragraph}>
          If the problem persists, please don&apos;t hesitate to contact our
          support team and we&apos;ll be happy to assist you.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          Thank you for choosing MTG Meal. We&apos;re here to help!
        </Text>
      </Container>
    </Body>
  </Html>
);

// Styles
const main: CSSProperties = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const container: CSSProperties = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "560px",
  borderRadius: "8px",
};

const heading: CSSProperties = {
  fontSize: "24px",
  fontWeight: "bold",
  textAlign: "center",
  color: "#dc2626",
  margin: "0 0 24px",
};

const paragraph: CSSProperties = {
  fontSize: "16px",
  lineHeight: "26px",
  color: "#4b5563",
  margin: "0 0 16px",
};

const infoBox: CSSProperties = {
  backgroundColor: "#fef2f2",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
  borderLeft: "4px solid #dc2626",
};

const infoTitle: CSSProperties = {
  fontSize: "16px",
  fontWeight: "bold",
  color: "#1f2937",
  margin: "0 0 12px",
};

const infoText: CSSProperties = {
  fontSize: "14px",
  color: "#4b5563",
  margin: "4px 0",
};

const stepsBox: CSSProperties = {
  backgroundColor: "#f3f4f6",
  borderRadius: "8px",
  padding: "16px",
  margin: "16px 0",
};

const stepText: CSSProperties = {
  fontSize: "14px",
  color: "#4b5563",
  margin: "6px 0",
};

const hr: CSSProperties = {
  borderColor: "#e5e7eb",
  margin: "32px 0",
};

const footer: CSSProperties = {
  fontSize: "14px",
  color: "#6b7280",
  textAlign: "center",
};

export default PaymentFailedTemplate;
