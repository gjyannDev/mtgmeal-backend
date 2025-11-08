import { Router } from "express";
import { logOutController, refreshController, signInController, signUpController } from "../controllers/auth.controller";

const authRouter = Router();

authRouter.post("/signup", signUpController);
authRouter.post("/signin", signInController);
authRouter.get("/logout", logOutController);
authRouter.get("/refresh", refreshController);

export default authRouter;
