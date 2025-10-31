export enum UserRole {
  Customer = "customer",
  Admin = "admin",
  Rider = "rider",
  Kitchen = "kitchen",
}

export const enum VerificationCodeType {
  EmailVerification = "email_verification",
  PasswordReset = "password_reset",
}

export type CreateAccount = {
  email: string;
  password: string;
  role: UserRole;
  userAgent?: string;
};
