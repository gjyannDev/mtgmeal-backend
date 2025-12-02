import { NODE_ENV } from "../../../config/env";
import resend from "../../../config/resend";
import { sendEmailParams } from "../types/auth.types";

const getFromEmail = () =>
  NODE_ENV === "development" ? "onboarding@resend.dev" : "";

const getToEmail = (to: string) =>
  NODE_ENV === "development" ? "delivered@resend.dev" : to;

export const sendEmail = async (params: sendEmailParams) => {
  return await resend.emails.send({
    from: getFromEmail(),
    to: getToEmail(params.to),
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
};
