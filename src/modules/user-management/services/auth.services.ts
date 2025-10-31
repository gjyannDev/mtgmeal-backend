import { oneYearFromNow } from "../../../utils/date";
import UserModel from "../models/user.model";
import VerificationCodeModel from "../models/verification.model";
import { CreateAccount, VerificationCodeType } from "../types/user.types";

export const createAccount = async (userData: CreateAccount) => {
  //Verify existing user doesnt exist
  const isExistingUser = await UserModel.exists({
    email: userData.email,
  });

  //create user
  const user = await UserModel.create({
    email: userData.email,
    password: userData.password,
    role: userData.role,
  });

  //create verification code
  const verification_code = await VerificationCodeModel.create({
    userId: user._id,
    type: VerificationCodeType.EmailVerification,
    expiresAt: oneYearFromNow(),
  });
  //send verification email
  //create session
  //sign access token & refresh token
  //return user & tokens
};
