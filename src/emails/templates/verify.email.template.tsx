import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { VerifyEmailProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const VerifyEmailTemplate = ({
  customerName,
  verificationUrl,
}: VerifyEmailProps) => (
  <Html>
    <Head />
    <Preview>Verify your email address for MTG Meal</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Verify Your Email Address</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          Welcome to MTG Meal! Please verify your email address by clicking the
          button below.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={verificationUrl}>
            Verify Email Address
          </Button>
        </Section>
        <Text style={paragraph}>
          If you didn&apos;t create an account with MTG Meal, you can safely
          ignore this email.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          If the button doesn&apos;t work, copy and paste this link into your
          browser:
        </Text>
        <Link href={verificationUrl} style={link}>
          {verificationUrl}
        </Link>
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
  margin: "0 0 8px",
};

const link: CSSProperties = {
  fontSize: "14px",
  color: "#2563eb",
  wordBreak: "break-all",
};

export default VerifyEmailTemplate;
