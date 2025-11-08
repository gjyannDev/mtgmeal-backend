import { Router } from "express";
import {
  logOutController,
  refreshController,
  signInController,
  signUpController,
  verifyEmailController,
} from "../controllers/auth.controller";

const authRouter = Router();

authRouter.post("/signup", signUpController);
authRouter.post("/signin", signInController);
authRouter.get("/logout", logOutController);
authRouter.get("/refresh", refreshController);
authRouter.get("/email/verify/:code", verifyEmailController);

export default authRouter;
