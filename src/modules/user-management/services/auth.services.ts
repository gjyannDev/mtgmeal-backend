import jwt from "jsonwebtoken";
import AppErrorCode from "../../../constants/appErrorCode";
import { JWT_REFRESH_SECRET, JWT_SECRET } from "../../../constants/env";
import { CONFLICT, UNAUTHORIZED } from "../../../constants/http";
import appAssert from "../../../utils/appAssert.utils";
import { oneYearFromNow } from "../../../utils/date";
import { refreshTokenSignOptions, signToken } from "../../../utils/jwt";
import SessionModel from "../models/session.model";
import UserModel from "../models/user.model";
import VerificationCodeModel from "../models/verification.model";
import {
  CreateAccountParams,
  SignInAccountParams,
  UserRole,
  VerificationCodeType,
} from "../types/user.types";

export const createAccount = async (userData: CreateAccountParams) => {
  console.log(userData);
  //Verify existing user doesnt exist
  const isExistingUser = await UserModel.exists({
    email: userData.email,
  });
  appAssert(
    !isExistingUser,
    CONFLICT,
    "Email already in use",
    AppErrorCode.EmailAlreadyInUse
  );

  //create user
  const user = await UserModel.create({
    email: userData.email,
    password: userData.password,
    role: userData.role,
  });
  const user_id = user._id;

  //create verification code
  const verification_code = await VerificationCodeModel.create({
    userId: user_id,
    type: VerificationCodeType.EmailVerification,
    expiresAt: oneYearFromNow(),
  });

  //send verification email

  //create session
  const session = await SessionModel.create({
    user_id,
    userAgent: userData.userAgent,
  });

  const sessionInfo = {
    sessionId: session._id,
  };

  //sign access token & refresh token
  const refresh_token = signToken(sessionInfo, refreshTokenSignOptions);
  const access_token = signToken({
    ...sessionInfo,
    userId: user_id,
  });

  //return user & tokens
  return {
    user: user.omitPassword(),
    access_token,
    refresh_token,
  };
};

export const signInAccount = async (userData: SignInAccountParams) => {
  //Get the user by email
  const user = await UserModel.findOne({ email: userData.email });
  appAssert(
    user,
    UNAUTHORIZED,
    "Invalid Email",
    AppErrorCode.InvalidEmailPassword
  );
  const user_id = user._id;

  //validate password from the request
  const isPasswordMatch = await user.comparePassword(userData.password);
  appAssert(
    isPasswordMatch,
    UNAUTHORIZED,
    "Invalid email or password",
    AppErrorCode.InvalidEmailPassword
  );

  //create a session
  const session = await SessionModel.create({
    user_id,
    userAgent: userData.userAgent,
  });

  const sessionInfo = {
    sessionId: session._id,
  };

  //sign access token and refresh token
  const refresh_token = signToken(sessionInfo, refreshTokenSignOptions);
  const access_token = signToken({
    ...sessionInfo,
    userId: user_id,
  });

  //return user and tokens
  return {
    user: user.omitPassword(),
    access_token,
    refresh_token,
  };
};
