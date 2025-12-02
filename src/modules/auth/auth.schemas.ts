import z from "zod";

export const verificationCodeSchema = z.string().min(1).max(24);

export const passwordSchema = z.string().min(8).max(255);
export const emailSchema = z.email().min(1).max(255);

export const resetPasswordScehma = z.object({
  password: passwordSchema,
  verificationCode: verificationCodeSchema,
});
