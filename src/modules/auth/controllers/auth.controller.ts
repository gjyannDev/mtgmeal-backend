import AppErrorCode from "../../../constants/appErrorCode";
import { NOT_FOUND, UNAUTHORIZED } from "../../../constants/httpStatusCode";
import { clearAuthCookies } from "../../../modules/auth/utils/jwt.utils";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import {
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  setAuthCookies,
} from "../../../utils/cookie.utils";
import response from "../../../utils/response.utils";
import { logger } from "../../../utils/logs.utils";
import { UserRole } from "../../user/types/user.types";
import AuthService from "../services/auth.services";

export default class AuthController {
  constructor(private readonly authService: AuthService) {}

  signUpController = catchErrors(async (req, res) => {
    const request_data = {
      ...req.body,
      userAgent: req.headers["user-agent"],
    };

    const result = await this.authService.createCustomerAccount(request_data);

    logger.info("Pending signup created for email=%s", result.email);

    return response.created(res, result);
  });

  customerSignInController = catchErrors(async (req, res) => {
    const request_data = {
      ...req.body,
      userAgent: req.headers["user-agent"],
    };

    const { user, access_token, refresh_token } =
      await this.authService.signInAccount(request_data, {
        allowedRoles: [UserRole.Customer],
      });
    logger.info("Processed sign in. user=%s", user.userId);

    return response.ok(
      setAuthCookies({ res, access_token, refresh_token }),
      user,
      "Sign in successful",
    );
  });

  refreshController = catchErrors(async (req, res) => {
    const authHeader = req.headers?.authorization;
    const bearer = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : undefined;

    const refresh_token =
      (req.cookies?.refreshToken as string | undefined) || bearer;
    appAssert(
      refresh_token,
      UNAUTHORIZED,
      "Missing Refresh Token",
      AppErrorCode.MissingRefreshToken,
    );

    const { access_token, new_refresh_token } =
      await this.authService.refreshAccessToken(refresh_token);
    logger.info(
      "Processed new refresh token. refresh_token=%s",
      new_refresh_token,
    );

    if (new_refresh_token) {
      res.cookie(
        "refreshToken",
        new_refresh_token,
        getRefreshTokenCookieOptions(),
      );
    }

    res.cookie("accessToken", access_token, getAccessTokenCookieOptions());

    return response.ok(
      res,
      {
        accessToken: access_token,
        refreshToken: new_refresh_token || undefined,
      },
      "Access Token Refreshed",
    );
  });

  verifyEmailController = catchErrors(async (req, res) => {
    const { email, code } = req.body;
    const userAgent = req.headers["user-agent"];

    const { user, access_token, refresh_token } =
      await this.authService.verifyEmail({ email, code, userAgent });

    logger.info("Email verified and user created. user=%s", user.userId);

    return response.ok(
      setAuthCookies({ res, access_token, refresh_token }),
      user,
      "Email was successfully verified",
    );
  });

  sendEmailPasswordResetController = catchErrors(async (req, res) => {
    await this.authService.sendEmailPasswordReset(req.body.email);

    return response.ok(res, { emailSent: true }, "Password Reset Email Sent.");
  });

  resetPasswordController = catchErrors(async (req, res) => {
    await this.authService.resetPassword(req.body);

    return response.ok(
      clearAuthCookies(res),
      { reset: true },
      "Password Reset Successful",
    );
  });

  logOutController = catchErrors(async (req, res) => {
    const accessToken = req.cookies?.accessToken as string | undefined;

    await this.authService.logOut(accessToken);

    return response.ok(
      clearAuthCookies(res),
      { loggedOut: true },
      "Log out successful",
    );
  });

  resetPasswordByUserIdController = catchErrors(async (req, res) => {
    const { userId } = req.params as { userId: string };
    const { password } = req.body;

    appAssert(userId, NOT_FOUND, "Missing User ID.");

    await this.authService.resetPasswordByUserId({
      password,
      userId,
    });

    return response.ok(res, { reset: true }, "Password Reset Successful");
  });

  changePasswordSelfServiceController = catchErrors(async (req, res) => {
    const { userId } = req.params as { userId: string };
    const { currentPassword, newPassword } = req.body;

    appAssert(userId, NOT_FOUND, "Missing User ID.");

    await this.authService.resetPasswordSelfService({
      userId,
      currentPassword,
      newPassword,
    });

    return response.ok(
      clearAuthCookies(res),
      { reset: true },
      "Password Changed Successfully",
    );
  });

  resendVerificationEmailController = catchErrors(async (req, res) => {
    const result = await this.authService.resendVerificationEmail(
      req.body.email,
    );

    return response.ok(res, result, "Verification email resent successfully");
  });

  deleteCustomerAccountController = catchErrors(async (req, res) => {
    const userId = req.userId;
    const { password } = req.body;

    appAssert(userId, UNAUTHORIZED, "Missing User ID.");

    await this.authService.deleteCustomerAccount(String(userId), password);

    return response.ok(
      clearAuthCookies(res),
      { deleted: true },
      "Account deleted successfully",
    );
  });

  getDeleteAccountPreCheckController = catchErrors(async (req, res) => {
    const userId = req.userId;

    appAssert(userId, UNAUTHORIZED, "Missing User ID.");

    const result = await this.authService.getDeleteAccountPreCheck(
      String(userId),
    );

    return response.ok(res, result, "Pre-check completed");
  });
}
