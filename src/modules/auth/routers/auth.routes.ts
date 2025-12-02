import { Router } from "express";
import {
  logOutController,
  refreshController,
  resetPasswordController,
  sendEmailPasswordResetController,
  customerSignInController,
  signUpController,
  verifyEmailController,
} from "../controllers/auth.controller";

const authRouter = Router();

//Post
authRouter.post("/signup", signUpController);
authRouter.post("/signin", customerSignInController);
authRouter.post("/password/forgot", sendEmailPasswordResetController);
authRouter.post("/password/reset", resetPasswordController);

//Get
authRouter.get("/logout", logOutController);
authRouter.get("/refresh", refreshController);
authRouter.get("/email/verify/:code", verifyEmailController);

export default authRouter;
