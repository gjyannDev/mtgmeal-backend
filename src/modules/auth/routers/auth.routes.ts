import { Router } from "express";
import {
  logOutController,
  refreshController,
  resetPasswordController,
  sendEmailPasswordResetController,
  signInController,
  signUpController,
  verifyEmailController,
} from "../controllers/auth.controller";

const authRouter = Router();
  
//Post
authRouter.post("/signup", signUpController);
authRouter.post("/signin", signInController);
authRouter.post("/password/forgot", sendEmailPasswordResetController);
authRouter.post("/password/reset", resetPasswordController);

//Get
authRouter.get("/logout", logOutController);
authRouter.get("/refresh", refreshController);
authRouter.get("/email/verify/:code", verifyEmailController);

export default authRouter;
