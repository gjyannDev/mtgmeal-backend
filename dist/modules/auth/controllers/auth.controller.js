"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const jwt_utils_1 = require("../../../modules/auth/utils/jwt.utils");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const cookie_utils_1 = require("../../../utils/cookie.utils");
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const logs_utils_1 = require("../../../utils/logs.utils");
const user_types_1 = require("../../user/types/user.types");
class AuthController {
    constructor(authService) {
        this.authService = authService;
        this.signUpController = (0, catchError_utils_1.default)(async (req, res) => {
            const request_data = {
                ...req.body,
                userAgent: req.headers["user-agent"],
            };
            const result = await this.authService.createCustomerAccount(request_data);
            logs_utils_1.logger.info("Pending signup created for email=%s", result.email);
            return response_utils_1.default.created(res, result);
        });
        this.customerSignInController = (0, catchError_utils_1.default)(async (req, res) => {
            const request_data = {
                ...req.body,
                userAgent: req.headers["user-agent"],
            };
            const { user, access_token, refresh_token } = await this.authService.signInAccount(request_data, {
                allowedRoles: [user_types_1.UserRole.Customer],
            });
            logs_utils_1.logger.info("Processed sign in. user=%s", user.userId);
            return response_utils_1.default.ok((0, cookie_utils_1.setAuthCookies)({ res, access_token, refresh_token }), user, "Sign in successful");
        });
        this.refreshController = (0, catchError_utils_1.default)(async (req, res) => {
            const authHeader = req.headers?.authorization;
            const bearer = authHeader?.startsWith("Bearer ")
                ? authHeader.slice(7)
                : undefined;
            const refresh_token = req.cookies?.refreshToken || bearer;
            (0, appAssert_utils_1.default)(refresh_token, httpStatusCode_1.UNAUTHORIZED, "Missing Refresh Token", "MISSING_REFRESH_TOKEN" /* AppErrorCode.MissingRefreshToken */);
            const { access_token, new_refresh_token } = await this.authService.refreshAccessToken(refresh_token);
            logs_utils_1.logger.info("Processed new refresh token. refresh_token=%s", new_refresh_token);
            if (new_refresh_token) {
                res.cookie("refreshToken", new_refresh_token, (0, cookie_utils_1.getRefreshTokenCookieOptions)());
            }
            res.cookie("accessToken", access_token, (0, cookie_utils_1.getAccessTokenCookieOptions)());
            return response_utils_1.default.ok(res, {
                accessToken: access_token,
                refreshToken: new_refresh_token || undefined,
            }, "Access Token Refreshed");
        });
        this.verifyEmailController = (0, catchError_utils_1.default)(async (req, res) => {
            const { email, code } = req.body;
            const userAgent = req.headers["user-agent"];
            const { user, access_token, refresh_token } = await this.authService.verifyEmail({ email, code, userAgent });
            logs_utils_1.logger.info("Email verified and user created. user=%s", user.userId);
            return response_utils_1.default.ok((0, cookie_utils_1.setAuthCookies)({ res, access_token, refresh_token }), user, "Email was successfully verified");
        });
        this.sendEmailPasswordResetController = (0, catchError_utils_1.default)(async (req, res) => {
            await this.authService.sendEmailPasswordReset(req.body.email);
            return response_utils_1.default.ok(res, { emailSent: true }, "Password Reset Email Sent.");
        });
        this.resetPasswordController = (0, catchError_utils_1.default)(async (req, res) => {
            await this.authService.resetPassword(req.body);
            return response_utils_1.default.ok((0, jwt_utils_1.clearAuthCookies)(res), { reset: true }, "Password Reset Successful");
        });
        this.logOutController = (0, catchError_utils_1.default)(async (req, res) => {
            const accessToken = req.cookies?.accessToken;
            await this.authService.logOut(accessToken);
            return response_utils_1.default.ok((0, jwt_utils_1.clearAuthCookies)(res), { loggedOut: true }, "Log out successful");
        });
        this.resetPasswordByUserIdController = (0, catchError_utils_1.default)(async (req, res) => {
            const { userId } = req.params;
            const { password } = req.body;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "Missing User ID.");
            await this.authService.resetPasswordByUserId({
                password,
                userId,
            });
            return response_utils_1.default.ok(res, { reset: true }, "Password Reset Successful");
        });
        this.changePasswordSelfServiceController = (0, catchError_utils_1.default)(async (req, res) => {
            const { userId } = req.params;
            const { currentPassword, newPassword } = req.body;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "Missing User ID.");
            await this.authService.resetPasswordSelfService({
                userId,
                currentPassword,
                newPassword,
            });
            return response_utils_1.default.ok((0, jwt_utils_1.clearAuthCookies)(res), { reset: true }, "Password Changed Successfully");
        });
        this.resendVerificationEmailController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = await this.authService.resendVerificationEmail(req.body.email);
            return response_utils_1.default.ok(res, result, "Verification email resent successfully");
        });
        this.deleteCustomerAccountController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            const { password } = req.body;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "Missing User ID.");
            await this.authService.deleteCustomerAccount(String(userId), password);
            return response_utils_1.default.ok((0, jwt_utils_1.clearAuthCookies)(res), { deleted: true }, "Account deleted successfully");
        });
        this.getDeleteAccountPreCheckController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.UNAUTHORIZED, "Missing User ID.");
            const result = await this.authService.getDeleteAccountPreCheck(String(userId));
            return response_utils_1.default.ok(res, result, "Pre-check completed");
        });
    }
}
exports.default = AuthController;
