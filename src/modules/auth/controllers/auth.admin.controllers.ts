import { OK } from "../../../constants/httpStatusCode";
import catchErrors from "../../../utils/catchError.utils";
import { setAuthCookies } from "../../../utils/cookie.utils";
import { UserRole } from "../../user/types/user.types";
import { signInSchema } from "../../user/user.schema";
import { signInAccount } from "../services/auth.services";

export const adminSignInController = catchErrors(async (req, res) => {
  const request_data = signInSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });

  const { access_token, refresh_token } = await signInAccount(request_data, {
    allowedRoles: [UserRole.Admin],
  });

  return setAuthCookies({ res, access_token, refresh_token })
    .status(OK)
    .json({ message: "Sign in Successfull" });
});
