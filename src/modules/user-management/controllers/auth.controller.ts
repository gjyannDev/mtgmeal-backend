import { CREATED, OK } from "../../../constants/http";
import catchErrors from "../../../utils/catchError.utils";
import { setAuthCookies } from "../../../utils/cookie";
import { createAccount, signInAccount } from "../services/auth.services";
import { signInSchema, signUpSchema } from "../user.schema";

export const signUpController = catchErrors(async (req, res) => {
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

export const signInController = catchErrors(async (req, res) => {
  //Validate the request
  const request_data = signInSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });

  //Call service
  const { access_token, refresh_token } = await signInAccount(request_data);

  return setAuthCookies({ res, access_token, refresh_token })
    .status(OK)
    .json({ message: "Sign in Successfull" });
});

export const logOutController = catchErrors(async (req, res) => {
  

});
