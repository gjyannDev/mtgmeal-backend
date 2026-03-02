import { Router } from "express";
import AuthController from "../controllers/auth.controller";
import AuthService from "../services/auth.services";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import { ParamsUserIdSchema } from "@/shared/schema/common.schema";
import {
  sendEmailRequestSchema,
  resetPasswordSchema,
  resetPasswordByIdSchema,
  resetPasswordSelfServiceSchema,
  verifyOTPSchema,
} from "../auth.schemas";
import { signInSchema, signUpSchema } from "../../user/user.schema";

const authRouter = Router();

const authService = new AuthService();
const authController = new AuthController(authService);

//Post
authRouter.post(
  "/signup",
  validateRequest({ body: signUpSchema }),
  authController.signUpController,
);
authRouter.post(
  "/signin",
  validateRequest({ body: signInSchema }),
  authController.customerSignInController,
);
authRouter.post(
  "/password/forgot",
  validateRequest({ body: sendEmailRequestSchema }),
  authController.sendEmailPasswordResetController,
);
authRouter.post(
  "/email/resend-verification",
  validateRequest({ body: sendEmailRequestSchema }),
  authController.resendVerificationEmailController,
);
authRouter.post(
  "/password/reset",
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPasswordController,
);
authRouter.patch(
  "/password/reset/:userId",
  validateRequest({
    body: resetPasswordByIdSchema,
    params: ParamsUserIdSchema,
  }),
  authController.resetPasswordByUserIdController,
);
authRouter.patch(
  "/password/change/:userId",
  validateRequest({
    body: resetPasswordSelfServiceSchema,
    params: ParamsUserIdSchema,
  }),
  authController.changePasswordSelfServiceController,
);

//Post - Email OTP Verification
authRouter.post(
  "/email/verify",
  validateRequest({ body: verifyOTPSchema }),
  authController.verifyEmailController,
);

//Get
authRouter.get("/logout", authController.logOutController);
authRouter.get("/refresh", authController.refreshController);

export default authRouter;
