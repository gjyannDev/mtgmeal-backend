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
import type { CancellationApprovedProps } from "../email.types";
import { formatCurrencyAmount } from "@/utils/utils";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const CancellationApprovedTemplate = ({
  customerName,
  subscriptionType,
  refundAmount,
  refundDays,
  endDate,
}: CancellationApprovedProps) => (
  <Html>
    <Head />
    <Preview>Your cancellation request has been approved</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Cancellation Approved</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          We&apos;ve processed your cancellation request for your{" "}
          <strong>{subscriptionType}</strong> subscription. We&apos;re sorry to
          see you go!
        </Text>
        <Section style={infoBox}>
          <Text style={infoTitle}>Cancellation Details</Text>
          <Text style={infoText}>
            <strong>Plan:</strong> {subscriptionType}
          </Text>
          <Text style={infoText}>
            <strong>Last Active Day:</strong> {endDate}
          </Text>
          <Text style={infoText}>
            <strong>Days Refunded:</strong> {refundDays} day
            {refundDays !== 1 ? "s" : ""}
          </Text>
          <Text style={infoText}>
            <strong>Refund Amount:</strong> ₱
            {formatCurrencyAmount(refundAmount)}
          </Text>
        </Section>
        <Text style={paragraph}>
          Your refund will be processed within 5-7 business days and will be
          credited back to your original payment method.
        </Text>
        <Text style={paragraph}>
          We hope you enjoyed our service. If you ever want to come back,
          we&apos;ll be here with open arms and delicious meals!
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          Thank you for being a part of MTG Meal. We hope to see you again soon!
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
  color: "#1f2937",
  margin: "0 0 24px",
};

const paragraph: CSSProperties = {
  fontSize: "16px",
  lineHeight: "26px",
  color: "#4b5563",
  margin: "0 0 16px",
};

const infoBox: CSSProperties = {
  backgroundColor: "#f3f4f6",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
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

const hr: CSSProperties = {
  borderColor: "#e5e7eb",
  margin: "32px 0",
};

const footer: CSSProperties = {
  fontSize: "14px",
  color: "#6b7280",
  textAlign: "center",
};

export default CancellationApprovedTemplate;
