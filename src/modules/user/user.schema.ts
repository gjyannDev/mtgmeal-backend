import z from "zod";
import { UserRole } from "./types/user.types";

const emailSchema = z.email().min(1).max(55);
const passwordSchema = z.string().min(8).max(55);

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(UserRole).default(UserRole.Customer),
  userAgent: z.string().optional(),
});

export const signUpSchema = signInSchema
  .extend({
    confirmPassword: passwordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password do not match",
    path: ["confirmPassword"],
  });

