import AppErrorCode from "../../../constants/appErrorCode";
import {
  CREATED,
  FORBIDDEN,
  OK,
  UNAUTHORIZED,
} from "../../../constants/httpStatusCode";
import {
  clearAuthCookies,
  verifyTokenByRole,
} from "../../../modules/auth/utils/jwt.utils";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import {
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  setAuthCookies,
} from "../../../utils/cookie.utils";
import { UserRole } from "../../user/types/user.types";
import { signInSchema, signUpSchema } from "../../user/user.schema";
import {
  emailSchema,
  resetPasswordScehma,
  verificationCodeSchema,
} from "../auth.schemas";
import SessionModel from "../models/session.model";
import {
  createCustomerAccount,
  refreshAccessToken,
  resetPassword,
  sendEmailPasswordReset,
  signInAccount,
  verifyEmail,
} from "../services/auth.services";

export const signUpController = catchErrors(async (req, res) => {
  const request_data = signUpSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });

  const { user, access_token, refresh_token } = await createCustomerAccount(
    request_data
  );

  return setAuthCookies({
    res,
    access_token,
    refresh_token,
  })
    .status(CREATED)
    .json(user);
});

export const customerSignInController = catchErrors(async (req, res) => {
  const request_data = signInSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });

  const { access_token, refresh_token } = await signInAccount(request_data, {
    allowedRoles: [UserRole.Customer],
  });

  return setAuthCookies({ res, access_token, refresh_token })
    .status(OK)
    .json({ message: "Sign in Successfull" });
});

export const logOutController = catchErrors(async (req, res) => {
  const access_token = (req.cookies?.accessToken as string) || undefined;

  appAssert(
    access_token,
    UNAUTHORIZED,
    "Missing Token",
    AppErrorCode.MissingAccessToken
  );

  try {
    const payload = verifyTokenByRole(access_token || "", UserRole.Customer);

    if (payload.sessionId) {
      await SessionModel.findByIdAndDelete(payload.sessionId);
    }

    return clearAuthCookies(res).json({
      success: true,
      message: "Log out successfull",
    });
  } catch (error) {
    res.status(FORBIDDEN).json({
      message: "Forbidden Invalid Role",
    });
  }
});

export const refreshController = catchErrors(async (req, res) => {
  const refresh_token = (req.cookies?.refreshToken as string) || undefined;
  appAssert(
    refresh_token,
    UNAUTHORIZED,
    "Missing Refresh Token",
    AppErrorCode.MissingRefreshToken
  );

  const { access_token, new_refresh_token } = await refreshAccessToken(
    refresh_token
  );

  if (new_refresh_token) {
    res.cookie(
      "refreshToken",
      new_refresh_token,
      getRefreshTokenCookieOptions()
    );
  }

  return res
    .status(OK)
    .cookie("accessToken", access_token, getAccessTokenCookieOptions())
    .json({ message: "Access Token Refreshed" });
});

export const verifyEmailController = catchErrors(async (req, res) => {
  const verification_code = verificationCodeSchema.parse(req.params.code);

  await verifyEmail(verification_code);

  return res.status(OK).json({ message: "Email was successfully verified" });
});

export const sendEmailPasswordResetController = catchErrors(
  async (req, res) => {
    const request_email_data = emailSchema.parse(req.body.email);

    await sendEmailPasswordReset(request_email_data);

    return res.status(OK).json({ message: "Password Reset Email Send." });
  }
);

export const resetPasswordController = catchErrors(async (req, res) => {
  const request_data = resetPasswordScehma.parse(req.body);

  await resetPassword(request_data);

  return clearAuthCookies(res).status(OK).json({
    message: "Password Reset Successfull",
  });
});
