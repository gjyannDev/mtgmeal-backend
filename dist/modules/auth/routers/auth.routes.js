"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = __importDefault(require("../controllers/auth.controller"));
const auth_services_1 = __importDefault(require("../services/auth.services"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireActiveSession_middleware_1 = __importDefault(require("../../../middleware/requireActiveSession.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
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
authRouter.patch("/password/reset/:userId", authenticate_middleware_1.default, requireActiveSession_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin), (0, validate_request_middleware_1.validateRequest)({
    body: auth_schemas_1.resetPasswordByIdSchema,
    params: common_schema_1.ParamsUserIdSchema,
}), authController.resetPasswordByUserIdController);
authRouter.patch("/password/change/:userId", authenticate_middleware_1.default, requireActiveSession_middleware_1.default, (0, validate_request_middleware_1.validateRequest)({
    body: auth_schemas_1.resetPasswordSelfServiceSchema,
    params: common_schema_1.ParamsUserIdSchema,
}), authController.changePasswordSelfServiceController);
//Post - Email OTP Verification
authRouter.post("/email/verify", (0, validate_request_middleware_1.validateRequest)({ body: auth_schemas_1.verifyOTPSchema }), authController.verifyEmailController);
//Get
authRouter.get("/logout", authController.logOutController);
authRouter.get("/refresh", authController.refreshController);
//Delete Account
authRouter.post("/account/delete", authenticate_middleware_1.default, requireActiveSession_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Customer), (0, validate_request_middleware_1.validateRequest)({ body: auth_schemas_1.deleteCustomerAccountSchema }), authController.deleteCustomerAccountController);
authRouter.get("/account/delete-check", authenticate_middleware_1.default, requireActiveSession_middleware_1.default, (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Customer), authController.getDeleteAccountPreCheckController);
exports.default = authRouter;
