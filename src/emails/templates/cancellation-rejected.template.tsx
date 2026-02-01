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
import type { CancellationRejectedProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const CancellationRejectedTemplate = ({
  customerName,
  subscriptionType,
  reason,
  contactUrl,
}: CancellationRejectedProps) => (
  <Html>
    <Head />
    <Preview>Update on your cancellation request</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Cancellation Request Update</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          We&apos;ve reviewed your cancellation request for your{" "}
          <strong>{subscriptionType}</strong> subscription. Unfortunately, we
          were unable to approve it at this time.
        </Text>
        <Section style={infoBox}>
          <Text style={infoTitle}>Reason</Text>
          <Text style={infoText}>{reason}</Text>
        </Section>
        <Text style={paragraph}>
          Your subscription remains active. If you believe this decision was
          made in error or would like to discuss further, please don&apos;t
          hesitate to contact our support team.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={contactUrl}>
            Contact Support
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          We&apos;re here to help and want to make sure you have the best
          experience possible.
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
  fontSize: "14px",
  fontWeight: "bold",
  color: "#991b1b",
  margin: "0 0 8px",
};

const infoText: CSSProperties = {
  fontSize: "14px",
  color: "#7f1d1d",
  margin: "0",
};

const buttonContainer: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
};

const button: CSSProperties = {
  backgroundColor: "#2563eb",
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

export default CancellationRejectedTemplate;
