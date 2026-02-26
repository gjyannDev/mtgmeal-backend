"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = __importDefault(require("../controllers/auth.controller"));
const auth_services_1 = __importDefault(require("../services/auth.services"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const common_schema_1 = require("../../../shared/schema/common.schema");
const auth_schemas_1 = require("../auth.schemas");
const user_schema_1 = require("../../user/user.schema");
const authRouter = (0, express_1.Router)();
const authService = new auth_services_1.default();
const authController = new auth_controller_1.default(authService);
//Post
authRouter.post("/signup", (0, validate_request_middleware_1.validateRequest)({ body: user_schema_1.signUpSchema }), authController.signUpController);
authRouter.post("/signin", (0, validate_request_middleware_1.validateRequest)({ body: user_schema_1.signInSchema }), authController.customerSignInController);
authRouter.post("/password/forgot", (0, validate_request_middleware_1.validateRequest)({ body: auth_schemas_1.sendEmailRequestSchema }), authController.sendEmailPasswordResetController);
authRouter.post("/email/resend-verification", (0, validate_request_middleware_1.validateRequest)({ body: auth_schemas_1.sendEmailRequestSchema }), authController.resendVerificationEmailController);
authRouter.post("/password/reset", (0, validate_request_middleware_1.validateRequest)({ body: auth_schemas_1.resetPasswordSchema }), authController.resetPasswordController);
authRouter.patch("/password/reset/:userId", (0, validate_request_middleware_1.validateRequest)({
    body: auth_schemas_1.resetPasswordByIdSchema,
    params: common_schema_1.ParamsUserIdSchema,
}), authController.resetPasswordByUserIdController);
authRouter.patch("/password/change/:userId", (0, validate_request_middleware_1.validateRequest)({
    body: auth_schemas_1.resetPasswordSelfServiceSchema,
    params: common_schema_1.ParamsUserIdSchema,
}), authController.changePasswordSelfServiceController);
//Get
authRouter.get("/logout", authController.logOutController);
authRouter.get("/refresh", authController.refreshController);
authRouter.get("/email/verify/:code", (0, validate_request_middleware_1.validateRequest)({ params: auth_schemas_1.VerifyEmailParamsSchema }), authController.verifyEmailController);
exports.default = authRouter;
