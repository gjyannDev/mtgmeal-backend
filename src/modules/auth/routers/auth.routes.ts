import { Router } from "express";
import AuthController from "../controllers/auth.controller";
import AuthService from "../services/auth.services";

const authRouter = Router();

const authService = new AuthService();
const authController = new AuthController(authService);

//Post
authRouter.post("/signup", authController.signUpController);
authRouter.post("/signin", authController.customerSignInController);
authRouter.post(
  "/password/forgot",
  authController.sendEmailPasswordResetController
);
authRouter.post("/password/reset", authController.resetPasswordController);
authRouter.patch(
  "/password/reset/:userId",
  authController.resetPasswordByUserIdController
);
authRouter.patch(
  "/password/change/:userId",
  authController.changePasswordSelfServiceController
);

//Get
authRouter.get("/logout", authController.logOutController);
authRouter.get("/refresh", authController.refreshController);
authRouter.get("/email/verify/:code", authController.verifyEmailController);

export default authRouter;
