import { randomUUID } from "crypto";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  BAD_REQUEST,
  CONFLICT,
  FORBIDDEN,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  TOO_MANY_REQUESTS,
  UNAUTHORIZED,
} from "../../../constants/httpStatusCode";
import {
  accessTokenSignOptions,
  refreshTokenSignOptions,
  signAccessToken,
  signRefreshToken,
  verifyToken,
} from "../../../modules/auth/utils/jwt.utils";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import { compareValue, hashValue } from "../../../utils/bcrypt.utils";
import {
  fifteenMinutesFromNow,
  fiveMinutesAgo,
  ONE_DAY_MS,
  thirtyDaysFromNow,
  twentyFourHoursFromNow,
} from "../../../utils/date.utils";
import UserModel from "../../user/models/user.model";
import UserRepository from "../../user/repository/user.repository";
import {
  CreateAccountParams,
  IUserDocument,
  SignInAccountOpts,
  SignInAccountParams,
  UserRole,
} from "../../user/types/user.types";
import SessionRepository from "../repository/session.repository";
import VerificationCodeRepository from "../repository/verification.repository";
import PendingSignupRepository from "../repository/pending-signup.repository";
import {
  IPendingSignupDocument,
  ResetPasswordByUserIdParams,
  ResetPasswordParams,
  ResetPasswordSelfServiceParams,
  VerificationCodeType,
  VerifyOTPParams,
} from "../types/auth.types";
import { sendEmailWithReact } from "@/emails/email.services";
import { VerifyOTPTemplate, PasswordResetTemplate } from "@/emails/templates";
import { generateOTP } from "../utils/otp.utils";
import { logFailedLogin } from "@/utils/security-logger";
import AdminProfile from "@/modules/user/models/admin-profile.model";
import RiderProfile from "@/modules/delivery/models/rider-profile.model";
import Subscription from "@/modules/orders/models/subscription.model";
import Order from "@/modules/orders/models/order.model";
import {
  OrderStatus,
  SubscriptionStatus,
} from "@/modules/orders/types/orders.types";

const MAX_OTP_ATTEMPTS = 5;

export default class AuthService {
  private readonly userBaseService = new BaseService<IUserDocument>(
    new UserRepository(),
  );
  private readonly pendingSignupBaseService =
    new BaseService<IPendingSignupDocument>(new PendingSignupRepository());

  constructor(
    private readonly userRepository = new UserRepository(),
    private readonly verificationCodeRepository = new VerificationCodeRepository(),
    private readonly sessionRepository = new SessionRepository(),
    private readonly pendingSignupRepository = new PendingSignupRepository(),
  ) {}

  async createCustomerAccount(userData: CreateAccountParams) {
    await this.userBaseService.withTransaction(
      async (session, registerPostCommit) => {
        // Check if email is already taken by a verified user
        const is_existing_user = await this.userRepository.findOne({
          filter: { email: userData.email },
        });
        appAssert(
          !is_existing_user,
          CONFLICT,
          "Email already in use!",
          AppErrorCode.EmailAlreadyInUse,
        );

        // Delete any existing pending signup for this email (allows re-signup)
        await this.pendingSignupRepository.deleteMany({
          filter: { email: userData.email },
          session,
        });

        // Hash password before storing in pending signup
        const hashedPassword = await hashValue(userData.password);

        // Create pending signup instead of real user
        const pending_signup =
          await this.pendingSignupRepository.createPendingSignup(
            {
              email: userData.email,
              password: hashedPassword,
              role: UserRole.Customer,
              expiresAt: twentyFourHoursFromNow(),
            },
            session,
          );

        // Generate OTP and hash it for storage
        const otp = generateOTP();
        const hashedOTP = await hashValue(otp);

        // Delete any existing verification codes for this pending signup
        await this.verificationCodeRepository.deleteMany({
          filter: {
            userId: pending_signup._id,
            type: VerificationCodeType.EmailVerification,
          },
          session,
        });

        await this.verificationCodeRepository.createVerificationCode(
          {
            userId: pending_signup._id,
            type: VerificationCodeType.EmailVerification,
            code: hashedOTP,
            expiresAt: fifteenMinutesFromNow(),
          },
          session,
        );

        registerPostCommit(async () => {
          const { data, error } = await sendEmailWithReact({
            to: userData.email,
            subject: "Your MTG Meal Verification Code",
            react: VerifyOTPTemplate({
              customerName: userData.email.split("@")[0],
              otpCode: otp,
            }),
          });

          if (error) console.error(error);
        });
      },
    );

    // Return outside withTransaction — MongoDB driver v4 may not
    // propagate the callback's return value, so we build the
    // response independently to avoid a TypeError in the controller.
    return {
      message: "Verification code sent to your email",
      email: userData.email,
    };
  }

  signInAccount = async (
    userData: SignInAccountParams,
    options: SignInAccountOpts = {},
  ) => {
    const email = userData.email;

    const filter = {
      email,
    };

    const user = await this.userRepository.findOne({ filter });
    if (!user) {
      logFailedLogin(email, "User not found");
      appAssert(
        false,
        UNAUTHORIZED,
        "Invalid email or password",
        AppErrorCode.InvalidEmailPassword,
      );
    }
    const user_id = user._id;

    if (options.allowedRoles && options.allowedRoles.length > 0) {
      const is_role_allowed = options.allowedRoles.includes(
        user.role as UserRole,
      );

      if (!is_role_allowed) {
        logFailedLogin(email, "Role not allowed");
        appAssert(
          false,
          UNAUTHORIZED,
          "Invalid email or password",
          AppErrorCode.InvalidEmailPassword,
        );
      }
    }

    // Block sign-in for anonymized (deleted) accounts
    if (user.isAnonymized) {
      logFailedLogin(email, "Anonymized account");
      appAssert(
        false,
        UNAUTHORIZED,
        "This account has been deleted.",
        AppErrorCode.InvalidEmailPassword,
      );
    }

    const isPasswordMatch = await user.comparePassword(userData.password);
    if (!isPasswordMatch) {
      logFailedLogin(email, "Invalid password");
      appAssert(
        false,
        UNAUTHORIZED,
        "Invalid email or password",
        AppErrorCode.InvalidEmailPassword,
      );
    }

    // Check if user account is deactivated
    if (user.role === UserRole.Admin || user.role === UserRole.Kitchen) {
      const profile = await AdminProfile.findOne({ userId: user._id });
      if (profile && !profile.isActive) {
        logFailedLogin(email, "Account deactivated");
        appAssert(
          false,
          FORBIDDEN,
          "Your account has been deactivated. Please contact the administrator.",
          AppErrorCode.ForbiddenResource,
        );
      }
    } else if (user.role === UserRole.Rider) {
      const profile = await RiderProfile.findOne({ userId: user._id });
      if (profile && !profile.isActive) {
        logFailedLogin(email, "Account deactivated");
        appAssert(
          false,
          FORBIDDEN,
          "Your account has been deactivated. Please contact the administrator.",
          AppErrorCode.ForbiddenResource,
        );
      }
    }

    // Update last login timestamp
    await this.userRepository.updateById({
      id: String(user_id),
      update: { lastLoginAt: new Date() },
    });

    const user_session = await this.sessionRepository.createSession({
      userId: user_id,
      userAgent: userData.userAgent,
    });
    const session_id = user_session._id;

    const refresh_token = signRefreshToken({
      sessionId: session_id,
    });

    const access_token = signAccessToken({
      userId: user._id,
      sessionId: session_id,
      role: user.role,
    });

    return {
      user: user.omitPassword(),
      access_token,
      refresh_token,
    };
  };

  refreshAccessToken = async (refreshToken: string) => {
    const { payload } = verifyToken(
      refreshToken,
      refreshTokenSignOptions.secret,
    );
    const now_date = Date.now();

    appAssert(
      payload,
      UNAUTHORIZED,
      "Invalid Refresh Token",
      AppErrorCode.InvalidRefreshToken,
    );

    const session = await this.sessionRepository.findById({
      id: payload.sessionId,
    });
    appAssert(
      session && session.expiresAt.getTime() > now_date,
      UNAUTHORIZED,
      "Session Expired",
      AppErrorCode.ExpiredToken,
    );

    const user_id = session.userId;
    const user = await this.userRepository.findById({ id: user_id });
    appAssert(
      user,
      UNAUTHORIZED,
      "User Not Found for Session",
      AppErrorCode.UserNotFound,
    );

    const session_need_refresh =
      session.expiresAt.getTime() - now_date <= ONE_DAY_MS;
    if (session_need_refresh) {
      session.expiresAt = thirtyDaysFromNow();
      await session.save();
    }

    const new_refresh_token = session_need_refresh
      ? signRefreshToken({
          sessionId: session._id,
        })
      : undefined;

    const access_token = signAccessToken({
      userId: user._id,
      sessionId: session._id,
      role: user.role,
    });

    return {
      new_refresh_token,
      access_token,
    };
  };

  verifyEmail = async ({ email, code, userAgent }: VerifyOTPParams) => {
    // Find the pending signup by email
    const pending_signup = await this.pendingSignupRepository.findOne({
      filter: { email },
    });
    appAssert(
      pending_signup,
      NOT_FOUND,
      "No pending signup found for this email. Please sign up again.",
      AppErrorCode.INVALIDVERIFICATIONCODE,
    );

    // Find the verification code for this pending signup
    const valid_code = await this.verificationCodeRepository.findOne({
      filter: {
        userId: pending_signup._id,
        type: VerificationCodeType.EmailVerification,
        expiresAt: { $gt: new Date() },
      },
    });
    appAssert(
      valid_code,
      NOT_FOUND,
      "Verification code expired. Please request a new one.",
      AppErrorCode.INVALIDVERIFICATIONCODE,
    );

    // Check brute-force attempt limit
    appAssert(
      (valid_code.attempts ?? 0) < MAX_OTP_ATTEMPTS,
      TOO_MANY_REQUESTS,
      "Too many failed attempts. Please request a new code.",
    );

    // Compare submitted OTP against stored hash
    const is_valid_otp = await compareValue(code, valid_code.code!);

    if (!is_valid_otp) {
      // Increment attempt counter
      await this.verificationCodeRepository.findByIdAndUpdate({
        id: valid_code._id,
        update: { $inc: { attempts: 1 } },
        options: { new: true },
      });

      appAssert(
        false,
        BAD_REQUEST,
        "Invalid verification code. Please try again.",
        AppErrorCode.INVALIDVERIFICATIONCODE,
      );
    }

    // Create the real user account using findOneAndUpdate with upsert
    // to bypass the pre('save') password hash hook (password is already hashed)
    const new_user = await UserModel.findOneAndUpdate(
      { email: pending_signup.email },
      {
        $setOnInsert: {
          email: pending_signup.email,
          password: pending_signup.password,
          role: pending_signup.role,
          verified: true,
        },
      },
      { upsert: true, new: true },
    );
    appAssert(
      new_user,
      INTERNAL_SERVER_ERROR,
      "Failed to create account",
      AppErrorCode.FAILEDEMAILVERIFICATION,
    );

    // Cleanup: delete pending signup and verification code
    await this.pendingSignupRepository.deleteById({ id: pending_signup._id });
    await this.verificationCodeRepository.deleteById({ id: valid_code._id });

    // Create session and generate tokens to automatically sign in the user
    const user_session = await this.sessionRepository.createSession({
      userId: new_user._id,
      userAgent: userAgent || "unknown",
    });
    const session_id = user_session._id;

    const refresh_token = signRefreshToken({
      sessionId: session_id,
    });

    const access_token = signAccessToken({
      userId: new_user._id,
      sessionId: session_id,
      role: new_user.role,
    });

    return {
      user: new_user.omitPassword(),
      access_token,
      refresh_token,
    };
  };

  sendEmailPasswordReset = async (email: String) => {
    try {
      const user = await this.userRepository.findOne({ filter: { email } });
      appAssert(user, NOT_FOUND, "User Not Found", AppErrorCode.UserNotFound);

      const filter = {
        userId: user._id,
        type: VerificationCodeType.PasswordReset,
        createdAt: { $gt: fiveMinutesAgo() },
      };

      const count = await this.verificationCodeRepository.countDoc({ filter });
      appAssert(
        count <= 1,
        TOO_MANY_REQUESTS,
        "Too many requests, please try again later",
      );

      // Generate OTP and hash it for storage
      const otp = generateOTP();
      const hashedOTP = await hashValue(otp);

      // Delete old password reset codes for this user
      await this.verificationCodeRepository.deleteMany({
        filter: {
          userId: user._id,
          type: VerificationCodeType.PasswordReset,
        },
      });

      await this.verificationCodeRepository.createVerificationCode({
        userId: user._id,
        type: VerificationCodeType.PasswordReset,
        code: hashedOTP,
        expiresAt: fifteenMinutesFromNow(),
      });

      const { data, error } = await sendEmailWithReact({
        to: user.email,
        subject: "Your MTG Meal Password Reset Code",
        react: PasswordResetTemplate({
          customerName: user.email.split("@")[0],
          otpCode: otp,
        }),
      });
      appAssert(
        data?.id,
        INTERNAL_SERVER_ERROR,
        `${error?.name} - ${error?.message}`,
      );

      return {
        emailSent: true,
        emailId: data?.id,
      };
    } catch (error: any) {
      console.error("SendPasswordResetError: ", error.message);
      return {};
    }
  };

  resetPassword = async (params: ResetPasswordParams) => {
    // Find user by email
    const user = await this.userRepository.findOne({
      filter: { email: params.email },
    });
    appAssert(user, NOT_FOUND, "User Not Found", AppErrorCode.UserNotFound);

    // Find valid verification code for this user
    const valid_code = await this.verificationCodeRepository.findOne({
      filter: {
        userId: user._id,
        type: VerificationCodeType.PasswordReset,
        expiresAt: { $gt: new Date() },
      },
    });
    appAssert(
      valid_code,
      NOT_FOUND,
      "Verification code expired. Please request a new one.",
      AppErrorCode.INVALIDVERIFICATIONCODE,
    );

    // Check brute-force attempt limit
    appAssert(
      (valid_code.attempts ?? 0) < MAX_OTP_ATTEMPTS,
      TOO_MANY_REQUESTS,
      "Too many failed attempts. Please request a new code.",
    );

    // Compare submitted OTP against stored hash
    const is_valid_otp = await compareValue(params.code, valid_code.code!);

    if (!is_valid_otp) {
      // Increment attempt counter
      await this.verificationCodeRepository.findByIdAndUpdate({
        id: valid_code._id,
        update: { $inc: { attempts: 1 } },
        options: { new: true },
      });

      appAssert(
        false,
        BAD_REQUEST,
        "Invalid verification code. Please try again.",
        AppErrorCode.INVALIDVERIFICATIONCODE,
      );
    }

    const update = { password: await hashValue(params.password) };
    const options = { new: true };

    const update_password = await this.userRepository.findByIdAndUpdate({
      id: user._id,
      update,
      options,
    });
    appAssert(
      update_password,
      INTERNAL_SERVER_ERROR,
      "Failed to reset password",
      AppErrorCode.FAILEDRESETPASSWORD,
    );

    await this.verificationCodeRepository.deleteById({ id: valid_code._id });

    await this.sessionRepository.deleteMany({ filter: { userId: user._id } });

    return {
      user: update_password.omitPassword(),
    };
  };

  async logOut(accessToken: string | undefined) {
    const { payload } = verifyToken(
      accessToken as string,
      accessTokenSignOptions.secret,
    );

    if (payload?.sessionId) {
      await this.sessionRepository.deleteById({ id: payload?.sessionId });
    }

    return true;
  }

  resetPasswordByUserId = async ({
    password,
    userId,
  }: ResetPasswordByUserIdParams) => {
    const update = { password: await hashValue(password) };
    const options = { new: true };

    const update_password = await this.userRepository.findByIdAndUpdate({
      id: userId,
      update,
      options,
    });
    appAssert(
      update_password,
      INTERNAL_SERVER_ERROR,
      "Failed to reset password",
      AppErrorCode.FAILEDRESETPASSWORD,
    );

    // Invalidate all active sessions for this user (logout everywhere)
    await this.sessionRepository.deleteMany({ filter: { userId } });

    return {
      user: update_password.omitPassword(),
    };
  };

  // Self-service password reset: requires current password, then sets new password and invalidates sessions
  resetPasswordSelfService = async ({
    userId,
    currentPassword,
    newPassword,
  }: ResetPasswordSelfServiceParams) => {
    const user = await this.userRepository.findById({ id: userId });
    appAssert(user, NOT_FOUND, "User Not Found", AppErrorCode.UserNotFound);

    const isMatch = await user.comparePassword(currentPassword);
    appAssert(
      isMatch,
      UNAUTHORIZED,
      "Invalid current password",
      AppErrorCode.InvalidEmailPassword,
    );

    const update = { password: await hashValue(newPassword) };
    const options = { new: true };

    const update_password = await this.userRepository.findByIdAndUpdate({
      id: userId,
      update,
      options,
    });
    appAssert(
      update_password,
      INTERNAL_SERVER_ERROR,
      "Failed to reset password",
      AppErrorCode.FAILEDRESETPASSWORD,
    );

    await this.sessionRepository.deleteMany({ filter: { userId } });

    return {
      user: update_password.omitPassword(),
    };
  };

  resendVerificationEmail = async (email: string) => {
    // Look up pending signup instead of user
    const pending_signup = await this.pendingSignupRepository.findOne({
      filter: { email },
    });
    appAssert(
      pending_signup,
      NOT_FOUND,
      "No pending signup found. Please sign up again.",
    );

    // Rate-limit: max 1 code in last 5 minutes
    const recentCode = await this.verificationCodeRepository.countDoc({
      filter: {
        userId: pending_signup._id,
        type: VerificationCodeType.EmailVerification,
        createdAt: { $gt: fiveMinutesAgo() },
      },
    });
    appAssert(
      recentCode <= 1,
      TOO_MANY_REQUESTS,
      "Too many requests, please try again later",
    );

    // Generate new OTP and hash it
    const otp = generateOTP();
    const hashedOTP = await hashValue(otp);

    // Delete old verification codes for this pending signup
    await this.verificationCodeRepository.deleteMany({
      filter: {
        userId: pending_signup._id,
        type: VerificationCodeType.EmailVerification,
      },
    });

    await this.verificationCodeRepository.createVerificationCode({
      userId: pending_signup._id,
      type: VerificationCodeType.EmailVerification,
      code: hashedOTP,
      expiresAt: fifteenMinutesFromNow(),
    });

    const { data, error } = await sendEmailWithReact({
      to: pending_signup.email,
      subject: "Your MTG Meal Verification Code",
      react: VerifyOTPTemplate({
        customerName: pending_signup.email.split("@")[0],
        otpCode: otp,
      }),
    });

    if (error) console.error(error);

    return {
      emailSent: true,
    };
  };

  deleteCustomerAccount = async (userId: string, password: string) => {
    const user = await this.userRepository.findById({ id: userId });
    appAssert(user, NOT_FOUND, "User not found", AppErrorCode.UserNotFound);
    appAssert(
      user.role === UserRole.Customer,
      BAD_REQUEST,
      "Only customer accounts can be deleted through this endpoint",
    );
    appAssert(
      !user.isAnonymized,
      BAD_REQUEST,
      "This account has already been deleted",
    );

    // Block during business hours (8am–8pm PHT / UTC+8)
    const nowPHT = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const phtHour = nowPHT.getUTCHours();
    appAssert(
      !(phtHour >= 8 && phtHour < 20),
      BAD_REQUEST,
      "Account deletion is only available outside business hours (8pm–8am PHT)",
    );

    // Block if any orders are currently being prepared or in delivery
    const blockingOrderCount = await Order.countDocuments({
      userId: user._id,
      orderStatus: {
        $in: [
          OrderStatus.InKitchen,
          OrderStatus.Prepared,
          OrderStatus.Assigned,
          OrderStatus.OutForDelivery,
        ],
      },
    });
    appAssert(
      blockingOrderCount === 0,
      BAD_REQUEST,
      "You have orders currently being prepared or delivered. Please wait until they are completed.",
    );

    const isPasswordMatch = await user.comparePassword(password);
    appAssert(
      isPasswordMatch,
      UNAUTHORIZED,
      "Incorrect password",
      AppErrorCode.InvalidEmailPassword,
    );

    await this.userBaseService.withTransaction(async (session) => {
      // Anonymize user record (keep for FK integrity with sale transactions/orders)
      await this.userRepository.findByIdAndUpdate({
        id: userId,
        update: {
          email: `deleted_${userId}@deleted.com`,
          password: await hashValue(randomUUID()),
          healthProfile: null,
          onboardingCompleted: false,
          isAnonymized: true,
        },
        options: { session },
      });

      // Cancel all active subscriptions
      await Subscription.updateMany(
        { userId: user._id, subscriptionStatus: SubscriptionStatus.Active },
        { $set: { subscriptionStatus: SubscriptionStatus.Cancelled } },
        { session },
      );

      // Cancel all orders that have not yet been delivered or picked up
      // Keeps: delivered, picked_up, on_hold, cancelled — needed for order history
      await Order.updateMany(
        {
          userId: user._id,
          orderStatus: {
            $in: [
              OrderStatus.Scheduled,
              OrderStatus.InKitchen,
              OrderStatus.Prepared,
              OrderStatus.Assigned,
              OrderStatus.OutForDelivery,
            ],
          },
        },
        { $set: { orderStatus: OrderStatus.Cancelled } },
        { session },
      );

      // Delete all sessions (forces immediate logout from all devices)
      await this.sessionRepository.deleteMany({
        filter: { userId: user._id },
        session,
      });
    });

    return { message: "Account deleted successfully" };
  };

  getDeleteAccountPreCheck = async (userId: string) => {
    // Business hours check (PHT = UTC+8)
    const nowPHT = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const phtHour = nowPHT.getUTCHours();
    const blockedByBusinessHours = phtHour >= 8 && phtHour < 20;

    // Count orders that would block deletion (currently in-progress)
    const blockingOrderCount = await Order.countDocuments({
      userId,
      orderStatus: {
        $in: [
          OrderStatus.InKitchen,
          OrderStatus.Prepared,
          OrderStatus.Assigned,
          OrderStatus.OutForDelivery,
        ],
      },
    });
    const blockedByActiveOrders = blockingOrderCount > 0;

    // Count active subscriptions (informational — non-blocking)
    const activeSubscriptionCount = await Subscription.countDocuments({
      userId,
      subscriptionStatus: SubscriptionStatus.Active,
    });

    // Count upcoming scheduled orders (informational — non-blocking)
    const upcomingOrderCount = await Order.countDocuments({
      userId,
      orderStatus: OrderStatus.Scheduled,
    });

    const canDelete = !blockedByBusinessHours && !blockedByActiveOrders;

    return {
      canDelete,
      blockedByActiveOrders,
      blockedByBusinessHours,
      blockingOrderCount,
      activeSubscriptionCount,
      upcomingOrderCount,
    };
  };
}
