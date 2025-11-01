import jwt from "jsonwebtoken";
import AppErrorCode from "../../../constants/appErrorCode";
import { JWT_REFRESH_SECRET, JWT_SECRET } from "../../../constants/env";
import { CONFLICT } from "../../../constants/http";
import appAssert from "../../../utils/appAssert.utils";
import { oneYearFromNow } from "../../../utils/date";
import SessionModel from "../models/session.model";
import UserModel from "../models/user.model";
import VerificationCodeModel from "../models/verification.model";
import {
  CreateAccountParams,
  UserRole,
  VerificationCodeType,
} from "../types/user.types";

export const createAccount = async (userData: CreateAccountParams) => {
  console.log(userData)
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

  //sign access token & refresh token
  const access_token = jwt.sign(
    {
      userId: user._id,
      sessionId: session._id,
    },
    JWT_SECRET,
    {
      audience: [UserRole.Customer, UserRole.Admin],
      expiresIn: "15m",
    }
  );

  const refresh_token = jwt.sign(
    {
      sessionId: session._id,
    },
    JWT_REFRESH_SECRET,
    {
      audience: [UserRole.Customer, UserRole.Admin],
      expiresIn: "30d",
    }
  );

  //return user & tokens
  return {
    user: user.omitPassword(),
    access_token,
    refresh_token,
  };
};
