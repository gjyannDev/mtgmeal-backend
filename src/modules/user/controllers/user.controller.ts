import { NOT_FOUND, OK } from "../../../constants/httpStatusCode";
import appAssert from "../../../utils/appAssert.utils";
import catchErrors from "../../../utils/catchError.utils";
import UserModel from "../models/user.model";

export default class UserController {
  constructor() {}

  getUserController = catchErrors(async (req, res) => {
    const user = await UserModel.findById(req.userId);
    appAssert(user, NOT_FOUND, "User not found");

    return res.status(OK).json(user.omitPassword());
  });
}
