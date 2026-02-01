import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { SubscriptionEndingReminderProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const SubscriptionEndingTemplate = ({
  customerName,
  subscriptionType,
  endDate,
  daysRemaining,
  renewUrl,
}: SubscriptionEndingReminderProps) => (
  <Html>
    <Head />
    <Preview>
      Your {subscriptionType} subscription is ending in {String(daysRemaining)}{" "}
      days
    </Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Subscription Ending Soon</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          Your <strong>{subscriptionType}</strong> subscription is ending soon.
          We wanted to give you a heads up so you don&apos;t miss any delicious
          meals!
        </Text>
        <Section style={infoBox}>
          <Text style={infoText}>
            <strong>Plan:</strong> {subscriptionType}
          </Text>
          <Text style={infoText}>
            <strong>End Date:</strong> {endDate}
          </Text>
          <Text style={infoText}>
            <strong>Days Remaining:</strong> {daysRemaining} day
            {daysRemaining !== 1 ? "s" : ""}
          </Text>
        </Section>
        <Text style={paragraph}>
          Don&apos;t let your healthy eating streak end! Renew your subscription
          now to continue enjoying our nutritious and delicious meals.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={renewUrl}>
            Renew Subscription
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          If you have any questions, feel free to contact our support team.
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
  color: "#f59e0b",
  margin: "0 0 24px",
};

const paragraph: CSSProperties = {
  fontSize: "16px",
  lineHeight: "26px",
  color: "#4b5563",
  margin: "0 0 16px",
};

const infoBox: CSSProperties = {
  backgroundColor: "#fef3c7",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
};

const infoText: CSSProperties = {
  fontSize: "14px",
  color: "#92400e",
  margin: "4px 0",
};

const buttonContainer: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
};

const button: CSSProperties = {
  backgroundColor: "#16a34a",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "bold",
  textDecoration: "none",
  textAlign: "center",
  padding: "12px 24px",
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

export default SubscriptionEndingTemplate;
