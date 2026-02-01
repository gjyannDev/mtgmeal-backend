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
import type { WelcomeSubscriptionProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const WelcomeSubscriptionTemplate = ({
  customerName,
  subscriptionType,
  startDate,
  endDate,
  deliveryWindow,
  mealsPerDay,
}: WelcomeSubscriptionProps) => (
  <Html>
    <Head />
    <Preview>Welcome to MTG Meal! Your subscription is now active 🎉</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Welcome to MTG Meal! 🎉</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          Thank you for subscribing to MTG Meal! We&apos;re thrilled to have you
          on board. Get ready to enjoy delicious, healthy meals delivered right
          to your doorstep.
        </Text>
        <Section style={infoBox}>
          <Text style={infoTitle}>Your Subscription Details</Text>
          <Text style={infoText}>
            <strong>Plan:</strong> {subscriptionType}
          </Text>
          <Text style={infoText}>
            <strong>Start Date:</strong> {startDate}
          </Text>
          <Text style={infoText}>
            <strong>End Date:</strong> {endDate}
          </Text>
          <Text style={infoText}>
            <strong>Delivery Window:</strong> {deliveryWindow}
          </Text>
          <Text style={infoText}>
            <strong>Meals Per Day:</strong> {mealsPerDay}
          </Text>
        </Section>
        <Text style={paragraph}>
          Your first delivery is on the way! Make sure someone is available to
          receive your meals during your selected delivery window.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href="https://mtgmeal.com/dashboard">
            View Your Dashboard
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          If you have any questions, our support team is always here to help.
          Enjoy your meals!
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
  color: "#16a34a",
  margin: "0 0 24px",
};

const paragraph: CSSProperties = {
  fontSize: "16px",
  lineHeight: "26px",
  color: "#4b5563",
  margin: "0 0 16px",
};

const infoBox: CSSProperties = {
  backgroundColor: "#f0fdf4",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
  borderLeft: "4px solid #16a34a",
};

const infoTitle: CSSProperties = {
  fontSize: "16px",
  fontWeight: "bold",
  color: "#166534",
  margin: "0 0 12px",
};

const infoText: CSSProperties = {
  fontSize: "14px",
  color: "#166534",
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

export default WelcomeSubscriptionTemplate;
