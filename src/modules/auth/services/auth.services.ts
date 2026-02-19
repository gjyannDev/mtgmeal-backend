import { APP_ORIGIN } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  CONFLICT,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  TOO_MANY_REQUESTS,
  UNAUTHORIZED,
  UNPROCESSABLE_CONTENT,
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
import { hashValue } from "../../../utils/bcrypt.utils";
import {
  fifteenMinutesFromNow,
  fiveMinutesAgo,
  ONE_DAY_MS,
  oneHourFromNow,
  thirtyDaysFromNow,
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
import {
  ResetPasswordByUserIdParams,
  ResetPasswordParams,
  ResetPasswordSelfServiceParams,
  VerificationCodeType,
} from "../types/auth.types";
import { sendEmailWithReact } from "@/emails/email.services";
import { VerifyEmailTemplate, PasswordResetTemplate } from "@/emails/templates";

export default class AuthService {
  private readonly userBaseService = new BaseService<IUserDocument>(
    new UserRepository(),
  );

  constructor(
    private readonly userRepository = new UserRepository(),
    private readonly verificationCodeRepository = new VerificationCodeRepository(),
    private readonly sessionRepository = new SessionRepository(),
  ) {}

  async createCustomerAccount(userData: CreateAccountParams) {
    return this.userBaseService.withTransaction(
      async (session, registerPostCommit) => {
        const is_existing_user = await this.userRepository.findOne({
          filter: { email: userData.email },
        });
        appAssert(
          !is_existing_user,
          CONFLICT,
          "Email already in use!",
          AppErrorCode.EmailAlreadyInUse,
        );

        const user = await this.userRepository.create(
          {
            email: userData.email,
            password: userData.password,
            role: UserRole.Customer,
          },
          session,
        );
        const user_id = user._id;

        const verification_code =
          await this.verificationCodeRepository.createVerificationCode(
            {
              userId: user_id,
              type: VerificationCodeType.EmailVerification,
              expiresAt: fifteenMinutesFromNow(),
            },
            session,
          );

        const user_session = await this.sessionRepository.createSession({
          userId: user_id,
          userAgent: userData.userAgent,
        });
        const session_id = user_session._id;

        registerPostCommit(async () => {
          const verification_url = `${APP_ORIGIN}/email/verify/${verification_code._id}`;

          const { data, error } = await sendEmailWithReact({
            to: user.email,
            subject: "Verify Your Email Address",
            react: VerifyEmailTemplate({
              customerName: user.email.split("@")[0],
              verificationUrl: verification_url,
            }),
          });

          if (error) console.error(error);
        });

        const refresh_token = signRefreshToken({
          sessionId: session_id,
        });

        const access_token = signAccessToken({
          userId: user._id,
          sessionId: session_id,
          role: user.role,
        });

        const created = user
          ? user.createdAt.getTime() === user.updatedAt.getTime()
          : false;

        return {
          user: user.omitPassword(),
          access_token,
          refresh_token,
          created,
        };
      },
    );
  }

  signInAccount = async (
    userData: SignInAccountParams,
    options: SignInAccountOpts = {},
  ) => {
    const filter = {
      email: userData.email,
    };

    const user = await this.userRepository.findOne({ filter });
    appAssert(
      user,
      UNAUTHORIZED,
      "Invalid Email",
      AppErrorCode.InvalidEmailPassword,
    );
    const user_id = user._id;

    if (options.allowedRoles && options.allowedRoles.length > 0) {
      const is_role_allowed = options.allowedRoles.includes(
        user.role as UserRole,
      );

      appAssert(
        is_role_allowed,
        UNAUTHORIZED,
        "Invalid email or password",
        AppErrorCode.InvalidEmailPassword,
      );
    }

    const isPasswordMatch = await user.comparePassword(userData.password);
    appAssert(
      isPasswordMatch,
      UNAUTHORIZED,
      "Invalid email or password",
      AppErrorCode.InvalidEmailPassword,
    );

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

  verifyEmail = async (code: string, userAgent?: string) => {
    const filter = {
      _id: code,
      type: VerificationCodeType.EmailVerification,
      expiresAt: { $gt: new Date() },
    };

    const valid_code = await this.verificationCodeRepository.findOne({
      filter,
    });
    appAssert(
      valid_code,
      NOT_FOUND,
      "Invalid or Expired Verification Code",
      AppErrorCode.INVALIDVERIFICATIONCODE,
    );

    const update_verified = await UserModel.findByIdAndUpdate(
      valid_code.userId,
      {
        verified: true,
      },
      { new: true },
    );
    appAssert(
      update_verified,
      INTERNAL_SERVER_ERROR,
      "Failed to Verify Email",
      AppErrorCode.FAILEDEMAILVERIFICATION,
    );

    await this.verificationCodeRepository.deleteById({ id: valid_code._id });

    // Create session and generate tokens to automatically sign in the user
    const user_session = await this.sessionRepository.createSession({
      userId: update_verified._id,
      userAgent: userAgent || "unknown",
    });
    const session_id = user_session._id;

    const refresh_token = signRefreshToken({
      sessionId: session_id,
    });

    const access_token = signAccessToken({
      userId: update_verified._id,
      sessionId: session_id,
      role: update_verified.role,
    });

    return {
      user: update_verified.omitPassword(),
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

      const expiresAt = oneHourFromNow();
      const verfication_code =
        await this.verificationCodeRepository.createVerificationCode({
          userId: user._id,
          type: VerificationCodeType.PasswordReset,
          expiresAt,
        });

      const verification_url = `${APP_ORIGIN}/password/reset?code=${
        verfication_code._id
      }&exp=${expiresAt.getTime()}`;

      const { data, error } = await sendEmailWithReact({
        to: user.email,
        subject: "Reset Your Password",
        react: PasswordResetTemplate({
          customerName: user.email.split("@")[0],
          resetUrl: verification_url,
        }),
      });
      appAssert(
        data?.id,
        INTERNAL_SERVER_ERROR,
        `${error?.name} - ${error?.message}`,
      );

      return {
        verification_url,
        emailId: data?.id,
      };
    } catch (error: any) {
      console.error("SendPasswordResetError: ", error.message);
      return {};
    }
  };

  resetPassword = async (params: ResetPasswordParams) => {
    const filter = {
      _id: params.verificationCode,
      type: VerificationCodeType.PasswordReset,
      expiresAt: { $gt: new Date() },
    };

    const valid_code = await this.verificationCodeRepository.findOne({
      filter,
    });
    appAssert(valid_code, NOT_FOUND, "Invalid or Expired Token");

    const update = { password: await hashValue(params.password) };
    const options = { new: true };

    const update_password = await this.userRepository.findByIdAndUpdate({
      id: valid_code.userId,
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

    const code_filter = {
      userId: valid_code.userId,
    };

    await this.sessionRepository.deleteMany({ filter: code_filter });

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
    const user = await this.userRepository.findOne({ filter: { email } });
    appAssert(user, NOT_FOUND, "User Not Found", AppErrorCode.UserNotFound);

    appAssert(
      !user.verified,
      UNPROCESSABLE_CONTENT,
      "Email is already verified",
    );

    const recentCode = await this.verificationCodeRepository.countDoc({
      filter: {
        userId: user._id,
        type: VerificationCodeType.EmailVerification,
        createdAt: { $gt: fiveMinutesAgo() },
      },
    });
    appAssert(
      recentCode <= 1,
      TOO_MANY_REQUESTS,
      "Too many requests, please try again later",
    );

    const verification_code =
      await this.verificationCodeRepository.createVerificationCode({
        userId: user._id,
        type: VerificationCodeType.EmailVerification,
        expiresAt: fifteenMinutesFromNow(),
      });

    const verification_url = `${APP_ORIGIN}/email/verify/${verification_code._id}`;

    const { data, error } = await sendEmailWithReact({
      to: user.email,
      subject: "Verify Your Email Address",
      react: VerifyEmailTemplate({
        customerName: user.email.split("@")[0],
        verificationUrl: verification_url,
      }),
    });

    if (error) console.error(error);

    return {
      emailSent: true,
    };
  };
}
