import catchErrors from "../../../utils/catchError.utils";
import { signUpSchema } from "../user.schema";

export const signUpHandler = catchErrors(async (req, res) => {
  //Validate the request
  const request = signUpSchema.parse({
    ...req.body,
    userAgent: req.headers["user-agent"],
  });
  //Call service

  //Return response
});
