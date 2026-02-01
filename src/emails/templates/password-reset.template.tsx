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
import type { PasswordResetProps } from "../email.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CSSProperties = Record<string, any>;

export const PasswordResetTemplate = ({
  customerName,
  resetUrl,
}: PasswordResetProps) => (
  <Html>
    <Head />
    <Preview>Reset your MTG Meal password</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Reset Your Password</Heading>
        <Text style={paragraph}>Hi {customerName},</Text>
        <Text style={paragraph}>
          We received a request to reset your password. Click the button below
          to create a new password.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={resetUrl}>
            Reset Password
          </Button>
        </Section>
        <Text style={paragraph}>
          This link will expire in 1 hour for security reasons.
        </Text>
        <Text style={paragraph}>
          If you didn&apos;t request a password reset, you can safely ignore
          this email. Your password will remain unchanged.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          If the button doesn&apos;t work, copy and paste this link into your
          browser:
        </Text>
        <Link href={resetUrl} style={link}>
          {resetUrl}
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

export default PasswordResetTemplate;
