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
import type { PasswordResetProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const PasswordResetTemplate = ({
  customerName,
  otpCode,
}: PasswordResetProps) => (
  <Html>
    <Head />
    <Preview>Your MTG Meal password reset code: {otpCode}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Reset Your Password</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          We received a request to reset your password. Use the verification
          code below to reset your password.
        </Text>
        <Section style={codeContainer}>
          <Text style={codeText}>{otpCode}</Text>
        </Section>
        <Text style={paragraph}>
          This code expires in <strong>15 minutes</strong>.
        </Text>
        <Text style={paragraph}>
          If you didn&apos;t request a password reset, you can safely ignore
          this email. Your password will remain unchanged.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>Do not share this code with anyone.</Text>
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

const codeContainer: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
  padding: "24px",
  backgroundColor: "#f3f4f6",
  borderRadius: "8px",
};

const codeText: CSSProperties = {
  fontSize: "36px",
  fontWeight: "bold",
  letterSpacing: "8px",
  color: "#1f2937",
  fontFamily: '"Courier New", monospace',
  margin: "0",
};

const hr: CSSProperties = {
  borderColor: "#e5e7eb",
  margin: "32px 0",
};

const footer: CSSProperties = {
  fontSize: "14px",
  color: "#6b7280",
  margin: "0",
};

export default PasswordResetTemplate;
