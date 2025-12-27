import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { setAuthCookies } from "../../../utils/cookie.utils";
import { logger } from "../../../utils/logs.utils";
import { UserRole } from "../../user/types/user.types";
import { signInSchema } from "../../user/user.schema";
import AuthService from "../services/auth.services";

export default class RiderAuthController {
  constructor(private readonly authService: AuthService) {}

  riderSignInController = catchErrors(async (req, res) => {
    const request_data = signInSchema.parse({
      ...req.body,
      userAgent: req.headers["user-agent"],
    });

    const { user, access_token, refresh_token } =
      await this.authService.signInAccount(request_data, {
        allowedRoles: [UserRole.Rider],
      });
    logger.info("Processed sign in. user=%s", user.userId);

    return setAuthCookies({ res, access_token, refresh_token })
      .status(OK)
      .json({
        message: "Sign in Successfull",
        user,
        accessToken: access_token,
        refreshToken: refresh_token,
      });
  });
}
