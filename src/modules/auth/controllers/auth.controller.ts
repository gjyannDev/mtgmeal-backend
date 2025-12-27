import AppErrorCode from "../../../constants/appErrorCode";
import { CREATED, OK, UNAUTHORIZED } from "../../../constants/httpStatusCode";
import { clearAuthCookies } from "../../../modules/auth/utils/jwt.utils";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import {
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  setAuthCookies,
} from "../../../utils/cookie.utils";
import { logger } from "../../../utils/logs.utils";
import { UserRole } from "../../user/types/user.types";
import { signInSchema, signUpSchema } from "../../user/user.schema";
import {
  emailSchema,
  resetPasswordScehma,
  verificationCodeSchema,
} from "../auth.schemas";
import AuthService from "../services/auth.services";

export default class AuthController {
  constructor(private readonly authService: AuthService) {}

  signUpController = catchErrors(async (req, res) => {
    const request_data = signUpSchema.parse({
      ...req.body,
      userAgent: req.headers["user-agent"],
    });

    const { user, access_token, refresh_token, created } =
      await this.authService.createCustomerAccount(request_data);

    logger.info("Processed account creation. created=%s", created);

    return setAuthCookies({
      res,
      access_token,
      refresh_token,
    })
      .status(CREATED)
      .json(user);
  });

  customerSignInController = catchErrors(async (req, res) => {
    const request_data = signInSchema.parse({
      ...req.body,
      userAgent: req.headers["user-agent"],
    });

    const { user, access_token, refresh_token } =
      await this.authService.signInAccount(request_data, {
        allowedRoles: [UserRole.Customer],
      });
    logger.info("Processed sign in. user=%s", user.userId);

    return setAuthCookies({ res, access_token, refresh_token })
      .status(OK)
      .json({ message: "Sign in Successfull" });
  });

  refreshController = catchErrors(async (req, res) => {
    const authHeader = req.headers?.authorization;
    const bearer = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : undefined;

    const refresh_token = (req.cookies?.refreshToken as string | undefined) || bearer;
    appAssert(
      refresh_token,
      UNAUTHORIZED,
      "Missing Refresh Token",
      AppErrorCode.MissingRefreshToken
    );

    const { access_token, new_refresh_token } =
      await this.authService.refreshAccessToken(refresh_token);
    logger.info(
      "Processed new refresh token. refresh_token=%s",
      new_refresh_token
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
      .json({
        message: "Access Token Refreshed",
        accessToken: access_token,
        refreshToken: new_refresh_token || undefined,
      });
  });

  verifyEmailController = catchErrors(async (req, res) => {
    const verification_code = verificationCodeSchema.parse(req.params.code);

    await this.authService.verifyEmail(verification_code);

    return res.status(OK).json({ message: "Email was successfully verified" });
  });

  sendEmailPasswordResetController = catchErrors(async (req, res) => {
    const request_email_data = emailSchema.parse(req.body.email);

    await this.authService.sendEmailPasswordReset(request_email_data);

    return res.status(OK).json({ message: "Password Reset Email Send." });
  });

  resetPasswordController = catchErrors(async (req, res) => {
    const request_data = resetPasswordScehma.parse(req.body);

    await this.authService.resetPassword(request_data);

    return clearAuthCookies(res).status(OK).json({
      message: "Password Reset Successfull",
    });
  });

  logOutController = catchErrors(async (req, res) => {
    const accessToken = req.cookies?.accessToken as string | undefined;

    await this.authService.logOut(accessToken);

    return clearAuthCookies(res).json({
      success: true,
      message: "Log out successful",
    });
  });
}
