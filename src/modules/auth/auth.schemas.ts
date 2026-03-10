import z from "zod";

export const verificationCodeSchema = z.string().min(1).max(24);

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(55, "Email is too long")
  .refine((val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: "Invalid email address",
  })
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Password must be atleast 8 characters")
  .max(55, "Password is too long")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/,
    "Must include upper, lower, number, and symbol",
  );

export const signInSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

type SignInValues = z.Infer<typeof signInSchema>;

export type AuthFormValues = SignInValues;

export const resetPasswordSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .length(6, "Code must be 6 digits")
    .regex(/^\d{6}$/, "Code must be numeric"),
  password: passwordSchema,
});

export const resetPasswordByIdSchema = z.object({
  password: passwordSchema,
});

export const resetPasswordSelfServiceSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
});

export const sendEmailRequestSchema = z.object({
  email: emailSchema,
});

export const VerifyEmailParamsSchema = z.object({
  code: verificationCodeSchema,
});

export const verifyOTPSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .length(6, "Code must be 6 digits")
    .regex(/^\d{6}$/, "Code must be numeric"),
});

export const deleteCustomerAccountSchema = z.object({
  password: z.string().min(1, "Password is required"),
});
