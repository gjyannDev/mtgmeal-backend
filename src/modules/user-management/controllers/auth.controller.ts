import { CREATED } from "../../../constants/http";
import catchErrors from "../../../utils/catchError.utils";
import { setAuthCookies } from "../../../utils/cookie";
import { createAccount } from "../services/auth.services";
import { signUpSchema } from "../user.schema";

export const signUpHandler = catchErrors(async (req, res) => {
  //Validate the request
  const request_data = signUpSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });

  //Call service
  const { user, access_token, refresh_token } = await createAccount(
    request_data
  );

  //set the cookie and return the response
  return setAuthCookies({
    res,
    access_token,
    refresh_token,
  })
    .status(CREATED)
    .json(user);
});
