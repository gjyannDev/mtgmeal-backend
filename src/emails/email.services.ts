import resend from "@/config/resend";
import { EMAIL_FROM, EMAIL_TEST_MODE } from "@/config/env";
import { logger } from "@/utils/logs.utils";
import * as React from "react";

export type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailWithReactParams = {
  to: string;
  subject: string;
  react: React.ReactElement;
};

const getFromEmail = () =>
  EMAIL_TEST_MODE ? "onboarding@resend.dev" : EMAIL_FROM;

const getToEmail = (to: string) =>
  EMAIL_TEST_MODE ? "delivered@resend.dev" : to;

/**
 * Send email with HTML content
 */
export const sendEmail = async ({
  to,
  subject,
  html,
  text,
}: SendEmailParams) => {
  try {
    const result = await resend.emails.send({
      from: getFromEmail(),
      to: getToEmail(to),
      subject,
      html,
      text: text || "",
    });

    // Resend returns API errors instead of throwing them
    if (result.error) {
      logger.error(`Failed to send email to ${to}: ${result.error.message}`);
    } else {
      logger.info(`Email sent successfully to ${to}: ${subject}`);
    }
    return result;
  } catch (error) {
    logger.error(`Failed to send email to ${to}: ${(error as Error).message}`);
    throw error;
  }
};

/**
 * Send email with React Email component
 * This is compatible with @react-email/components
 */
export const sendEmailWithReact = async ({
  to,
  subject,
  react,
}: SendEmailWithReactParams) => {
  try {
    const result = await resend.emails.send({
      from: getFromEmail(),
      to: getToEmail(to),
      subject,
      react,
    });

    // Resend returns API errors instead of throwing them
    if (result.error) {
      logger.error(
        `Failed to send React email to ${to}: ${result.error.message}`,
      );
    } else {
      logger.info(`React email sent successfully to ${to}: ${subject}`);
    }
    return result;
  } catch (error) {
    logger.error(
      `Failed to send React email to ${to}: ${(error as Error).message}`,
    );
    throw error;
  }
};

export default {
  sendEmail,
  sendEmailWithReact,
};
