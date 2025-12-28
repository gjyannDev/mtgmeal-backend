import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { setAuthCookies } from "../../../utils/cookie.utils";
import { logger } from "../../../utils/logs.utils";
import { UserRole } from "../../user/types/user.types";
import { signInSchema } from "../../user/user.schema";
import AuthService from "../services/auth.services";

export type SignInResponseMode = "minimal" | "full";

export function createSignInController(
  authService: AuthService,
  allowedRoles: UserRole[],
  responseMode: SignInResponseMode = "minimal"
) {
  return catchErrors(async (req, res) => {
    const request_data = signInSchema.parse({
      ...req.body,
      userAgent: req.headers["user-agent"],
    });

    const { user, access_token, refresh_token } =
      await authService.signInAccount(request_data, {
        allowedRoles,
      });
    logger.info("Processed sign in. user=%s", user.userId);

    const response =
      responseMode === "full"
        ? {
            message: "Sign in Successfull",
            data: {
              user,
              accessToken: access_token,
              refreshToken: refresh_token,
            },
          }
        : {
            message: "Sign in Successfull",
          };

    return setAuthCookies({ res, access_token, refresh_token })
      .status(OK)
      .json(response);
  });
}
