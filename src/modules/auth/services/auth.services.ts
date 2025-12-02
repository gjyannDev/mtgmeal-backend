import { APP_ORIGIN } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  CONFLICT,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  TOO_MANY_REQUESTS,
  UNAUTHORIZED,
} from "../../../constants/httpStatusCode";
import {
  RefreshTokenPayload,
  refreshTokenSignOptions,
  signAccessToken,
  signRefreshToken,
  verifyToken,
} from "../../../modules/auth/utils/jwt.utils";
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
import {
  CreateAccountParams,
  SignInAccountOpts,
  SignInAccountParams,
  UserRole,
} from "../../user/types/user.types";
import SessionModel from "../models/session.model";
import VerificationCodeModel from "../models/verification.model";
import { ResetPasswordParams, VerificationCodeType } from "../types/auth.types";
import { sendEmail } from "../utils/email.utils";
import {
  getPasswordResetTemplate,
  getVerifyEmailTemplate,
} from "../utils/emailTemplate.utils";

export const createCustomerAccount = async (userData: CreateAccountParams) => {
  const is_existing_user = await UserModel.exists({
    email: userData.email,
  });
  appAssert(
    !is_existing_user,
    CONFLICT,
    "Email already in use",
    AppErrorCode.EmailAlreadyInUse
  );

  const user = await UserModel.create({
    email: userData.email,
    password: userData.password,
    role: UserRole.Customer,
  });
  const user_id = user._id;

  const verification_code = await VerificationCodeModel.create({
    userId: user_id,
    type: VerificationCodeType.EmailVerification,
    expiresAt: fifteenMinutesFromNow(),
  });

  const verification_url = `${APP_ORIGIN}/email/verify/${verification_code._id}`;

  const { data, error } = await sendEmail({
    to: user.email,
    ...getVerifyEmailTemplate(verification_url),
  });
  if (error) console.error(error);

  const session = await SessionModel.create({
    userId: user_id,
    userAgent: userData.userAgent,
  });
  const session_id = session._id;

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

export const signInAccount = async (
  userData: SignInAccountParams,
  options: SignInAccountOpts = {}
) => {
  const user = await UserModel.findOne({ email: userData.email });
  appAssert(
    user,
    UNAUTHORIZED,
    "Invalid Email",
    AppErrorCode.InvalidEmailPassword
  );
  const user_id = user._id;

  if (options.allowedRoles && options.allowedRoles.length > 0) {
    const is_role_allowed = options.allowedRoles.includes(
      user.role as UserRole
    );

    appAssert(
      is_role_allowed,
      UNAUTHORIZED,
      "Invalid email or password",
      AppErrorCode.InvalidEmailPassword
    );
  }

  const isPasswordMatch = await user.comparePassword(userData.password);
  appAssert(
    isPasswordMatch,
    UNAUTHORIZED,
    "Invalid email or password",
    AppErrorCode.InvalidEmailPassword
  );

  const session = await SessionModel.create({
    userId: user_id,
    userAgent: userData.userAgent,
  });
  const session_id = session._id;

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

export const refreshAccessToken = async (refreshToken: string) => {
  const { payload } = verifyToken(refreshToken, refreshTokenSignOptions.secret);
  const now_date = Date.now();

  appAssert(
    payload,
    UNAUTHORIZED,
    "Invalid Refresh Token",
    AppErrorCode.InvalidRefreshToken
  );

  const session = await SessionModel.findById(payload.sessionId);
  appAssert(
    session && session.expiresAt.getTime() > now_date,
    UNAUTHORIZED,
    "Session Expired",
    AppErrorCode.ExpiredToken
  );

  const userId = session.userId;
  const user = await UserModel.findById(userId);
  appAssert(
    user,
    UNAUTHORIZED,
    "User Not Found for Session",
    AppErrorCode.UserNotFound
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

export const verifyEmail = async (code: string) => {
  const valid_code = await VerificationCodeModel.findOne({
    _id: code,
    type: VerificationCodeType.EmailVerification,
    expiresAt: { $gt: new Date() },
  });
  appAssert(
    valid_code,
    NOT_FOUND,
    "Invalid or Expired Verification Code",
    AppErrorCode.INVALIDVERIFICATIONCODE
  );

  const update_verified = await UserModel.findByIdAndUpdate(
    valid_code.userId,
    {
      verified: true,
    },
    { new: true }
  );
  appAssert(
    update_verified,
    INTERNAL_SERVER_ERROR,
    "Failed to Verify Email",
    AppErrorCode.FAILEDEMAILVERIFICATION
  );

  valid_code.deleteOne();

  return {
    user: update_verified.omitPassword(),
  };
};

export const sendEmailPasswordReset = async (email: String) => {
  try {
    const user = await UserModel.findOne({ email });
    appAssert(user, NOT_FOUND, "User Not Found", AppErrorCode.UserNotFound);

    const count = await VerificationCodeModel.countDocuments({
      userId: user._id,
      type: VerificationCodeType.PasswordReset,
      createdAt: { $gt: fiveMinutesAgo() },
    });
    appAssert(
      count <= 1,
      TOO_MANY_REQUESTS,
      "Too many requests, please try again later"
    );

    const expiresAt = oneHourFromNow();
    const verfication_code = await VerificationCodeModel.create({
      userId: user._id,
      type: VerificationCodeType.PasswordReset,
      expiresAt,
    });

    const verification_url = `${APP_ORIGIN}/password/reset?code=${
      verfication_code._id
    }&exp=${expiresAt.getTime()}`;

    const { data, error } = await sendEmail({
      to: user.email,
      ...getPasswordResetTemplate(verification_url),
    });
    appAssert(
      data?.id,
      INTERNAL_SERVER_ERROR,
      `${error?.name} - ${error?.message}`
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

export const resetPassword = async (params: ResetPasswordParams) => {
  const valid_code = await VerificationCodeModel.findOne({
    _id: params.verificationCode,
    type: VerificationCodeType.PasswordReset,
    expiresAt: { $gt: new Date() },
  });
  appAssert(valid_code, NOT_FOUND, "Invalid or Expired Token");

  const update_password = await UserModel.findByIdAndUpdate(
    valid_code.userId,
    {
      password: await hashValue(params.password),
    },
    { new: true }
  );
  appAssert(
    update_password,
    INTERNAL_SERVER_ERROR,
    "Failed to reset password",
    AppErrorCode.FAILEDRESETPASSWORD
  );

  await valid_code.deleteOne();

  await SessionModel.deleteMany({ userId: valid_code.userId });

  return {
    user: update_password.omitPassword(),
  };
};
