import { APP_ORIGIN } from "../../../config/env";
import AppErrorCode from "../../../constants/appErrorCode";
import {
  CONFLICT,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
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
import {
  fifteenMinutesFromNow,
  ONE_DAY_MS,
  thirtyDaysFromNow,
} from "../../../utils/date.utils";
import UserModel from "../../user/models/user.model";
import {
  CreateAccountParams,
  SignInAccountParams,
  UserRole,
} from "../../user/types/user.types";
import SessionModel from "../models/session.model";
import VerificationCodeModel from "../models/verification.model";
import { VerificationCodeType } from "../types/auth.types";
import { sendEmail } from "../utils/email.utils";
import { getVerifyEmailTemplate } from "../utils/emailTemplate.utils";

export const createCustomerAccount = async (userData: CreateAccountParams) => {
  const isExistingUser = await UserModel.exists({
    email: userData.email,
  });
  appAssert(
    !isExistingUser,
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

  const verification_url = `${APP_ORIGIN}/eamil/verify/${verification_code._id}`;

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

export const signInAccount = async (userData: SignInAccountParams) => {
  const user = await UserModel.findOne({ email: userData.email });
  appAssert(
    user,
    UNAUTHORIZED,
    "Invalid Email",
    AppErrorCode.InvalidEmailPassword
  );
  const user_id = user._id;

  const isPasswordMatch = await user.comparePassword(userData.password);
  appAssert(
    isPasswordMatch,
    UNAUTHORIZED,
    "Invalid email or password",
    AppErrorCode.InvalidEmailPassword
  );

  const session = await SessionModel.create({
    user_id,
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

  console.log("PAYLOAD: ", payload);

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

  const userId = (session as any).user_id ?? (session as any).userId;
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
