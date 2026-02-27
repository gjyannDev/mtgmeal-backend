"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("../../../config/env");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const jwt_utils_1 = require("../../../modules/auth/utils/jwt.utils");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const bcrypt_utils_1 = require("../../../utils/bcrypt.utils");
const date_utils_1 = require("../../../utils/date.utils");
const user_model_1 = __importDefault(require("../../user/models/user.model"));
const user_repository_1 = __importDefault(require("../../user/repository/user.repository"));
const user_types_1 = require("../../user/types/user.types");
const session_repository_1 = __importDefault(require("../repository/session.repository"));
const verification_repository_1 = __importDefault(require("../repository/verification.repository"));
const email_services_1 = require("../../../emails/email.services");
const templates_1 = require("../../../emails/templates");
class AuthService {
    constructor(userRepository = new user_repository_1.default(), verificationCodeRepository = new verification_repository_1.default(), sessionRepository = new session_repository_1.default()) {
        this.userRepository = userRepository;
        this.verificationCodeRepository = verificationCodeRepository;
        this.sessionRepository = sessionRepository;
        this.userBaseService = new BaseService_1.default(new user_repository_1.default());
        this.signInAccount = async (userData, options = {}) => {
            const filter = {
                email: userData.email,
            };
            const user = await this.userRepository.findOne({ filter });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.UNAUTHORIZED, "Invalid Email", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            const user_id = user._id;
            if (options.allowedRoles && options.allowedRoles.length > 0) {
                const is_role_allowed = options.allowedRoles.includes(user.role);
                (0, appAssert_utils_1.default)(is_role_allowed, httpStatusCode_1.UNAUTHORIZED, "Invalid email or password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            }
            const isPasswordMatch = await user.comparePassword(userData.password);
            (0, appAssert_utils_1.default)(isPasswordMatch, httpStatusCode_1.UNAUTHORIZED, "Invalid email or password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            const user_session = await this.sessionRepository.createSession({
                userId: user_id,
                userAgent: userData.userAgent,
            });
            const session_id = user_session._id;
            const refresh_token = (0, jwt_utils_1.signRefreshToken)({
                sessionId: session_id,
            });
            const access_token = (0, jwt_utils_1.signAccessToken)({
                userId: user._id,
                sessionId: session_id,
                role: user.role,
            });
            return {
                user: user.omitPassword(),
                access_token,
                refresh_token,
            };
        };
        this.refreshAccessToken = async (refreshToken) => {
            const { payload } = (0, jwt_utils_1.verifyToken)(refreshToken, jwt_utils_1.refreshTokenSignOptions.secret);
            const now_date = Date.now();
            (0, appAssert_utils_1.default)(payload, httpStatusCode_1.UNAUTHORIZED, "Invalid Refresh Token", "AUTH_INVALID_REFRESH_TOKEN" /* AppErrorCode.InvalidRefreshToken */);
            const session = await this.sessionRepository.findById({
                id: payload.sessionId,
            });
            (0, appAssert_utils_1.default)(session && session.expiresAt.getTime() > now_date, httpStatusCode_1.UNAUTHORIZED, "Session Expired", "AUTH_EXPIRED_TOKEN" /* AppErrorCode.ExpiredToken */);
            const user_id = session.userId;
            const user = await this.userRepository.findById({ id: user_id });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.UNAUTHORIZED, "User Not Found for Session", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
            const session_need_refresh = session.expiresAt.getTime() - now_date <= date_utils_1.ONE_DAY_MS;
            if (session_need_refresh) {
                session.expiresAt = (0, date_utils_1.thirtyDaysFromNow)();
                await session.save();
            }
            const new_refresh_token = session_need_refresh
                ? (0, jwt_utils_1.signRefreshToken)({
                    sessionId: session._id,
                })
                : undefined;
            const access_token = (0, jwt_utils_1.signAccessToken)({
                userId: user._id,
                sessionId: session._id,
                role: user.role,
            });
            return {
                new_refresh_token,
                access_token,
            };
        };
        this.verifyEmail = async (code, userAgent) => {
            const filter = {
                _id: code,
                type: "email_verification" /* VerificationCodeType.EmailVerification */,
                expiresAt: { $gt: new Date() },
            };
            const valid_code = await this.verificationCodeRepository.findOne({
                filter,
            });
            (0, appAssert_utils_1.default)(valid_code, httpStatusCode_1.NOT_FOUND, "Invalid or Expired Verification Code", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            const update_verified = await user_model_1.default.findByIdAndUpdate(valid_code.userId, {
                verified: true,
            }, { new: true });
            (0, appAssert_utils_1.default)(update_verified, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to Verify Email", "EMAIL_VERIFICATION_FAILED" /* AppErrorCode.FAILEDEMAILVERIFICATION */);
            await this.verificationCodeRepository.deleteById({ id: valid_code._id });
            // Create session and generate tokens to automatically sign in the user
            const user_session = await this.sessionRepository.createSession({
                userId: update_verified._id,
                userAgent: userAgent || "unknown",
            });
            const session_id = user_session._id;
            const refresh_token = (0, jwt_utils_1.signRefreshToken)({
                sessionId: session_id,
            });
            const access_token = (0, jwt_utils_1.signAccessToken)({
                userId: update_verified._id,
                sessionId: session_id,
                role: update_verified.role,
            });
            return {
                user: update_verified.omitPassword(),
                access_token,
                refresh_token,
            };
        };
        this.sendEmailPasswordReset = async (email) => {
            try {
                const user = await this.userRepository.findOne({ filter: { email } });
                (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User Not Found", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
                const filter = {
                    userId: user._id,
                    type: "password_reset" /* VerificationCodeType.PasswordReset */,
                    createdAt: { $gt: (0, date_utils_1.fiveMinutesAgo)() },
                };
                const count = await this.verificationCodeRepository.countDoc({ filter });
                (0, appAssert_utils_1.default)(count <= 1, httpStatusCode_1.TOO_MANY_REQUESTS, "Too many requests, please try again later");
                const expiresAt = (0, date_utils_1.oneHourFromNow)();
                const verfication_code = await this.verificationCodeRepository.createVerificationCode({
                    userId: user._id,
                    type: "password_reset" /* VerificationCodeType.PasswordReset */,
                    expiresAt,
                });
                const verification_url = `${env_1.APP_ORIGIN}/password/reset?code=${verfication_code._id}&exp=${expiresAt.getTime()}`;
                const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                    to: user.email,
                    subject: "Reset Your Password",
                    react: (0, templates_1.PasswordResetTemplate)({
                        customerName: user.email.split("@")[0],
                        resetUrl: verification_url,
                    }),
                });
                (0, appAssert_utils_1.default)(data?.id, httpStatusCode_1.INTERNAL_SERVER_ERROR, `${error?.name} - ${error?.message}`);
                return {
                    verification_url,
                    emailId: data?.id,
                };
            }
            catch (error) {
                console.error("SendPasswordResetError: ", error.message);
                return {};
            }
        };
        this.resetPassword = async (params) => {
            const filter = {
                _id: params.verificationCode,
                type: "password_reset" /* VerificationCodeType.PasswordReset */,
                expiresAt: { $gt: new Date() },
            };
            const valid_code = await this.verificationCodeRepository.findOne({
                filter,
            });
            (0, appAssert_utils_1.default)(valid_code, httpStatusCode_1.NOT_FOUND, "Invalid or Expired Token");
            const update = { password: await (0, bcrypt_utils_1.hashValue)(params.password) };
            const options = { new: true };
            const update_password = await this.userRepository.findByIdAndUpdate({
                id: valid_code.userId,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(update_password, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to reset password", "RESET_PASSWORD_FAILED" /* AppErrorCode.FAILEDRESETPASSWORD */);
            await this.verificationCodeRepository.deleteById({ id: valid_code._id });
            const code_filter = {
                userId: valid_code.userId,
            };
            await this.sessionRepository.deleteMany({ filter: code_filter });
            return {
                user: update_password.omitPassword(),
            };
        };
        this.resetPasswordByUserId = async ({ password, userId, }) => {
            const update = { password: await (0, bcrypt_utils_1.hashValue)(password) };
            const options = { new: true };
            const update_password = await this.userRepository.findByIdAndUpdate({
                id: userId,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(update_password, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to reset password", "RESET_PASSWORD_FAILED" /* AppErrorCode.FAILEDRESETPASSWORD */);
            // Invalidate all active sessions for this user (logout everywhere)
            await this.sessionRepository.deleteMany({ filter: { userId } });
            return {
                user: update_password.omitPassword(),
            };
        };
        // Self-service password reset: requires current password, then sets new password and invalidates sessions
        this.resetPasswordSelfService = async ({ userId, currentPassword, newPassword, }) => {
            const user = await this.userRepository.findById({ id: userId });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User Not Found", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
            const isMatch = await user.comparePassword(currentPassword);
            (0, appAssert_utils_1.default)(isMatch, httpStatusCode_1.UNAUTHORIZED, "Invalid current password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            const update = { password: await (0, bcrypt_utils_1.hashValue)(newPassword) };
            const options = { new: true };
            const update_password = await this.userRepository.findByIdAndUpdate({
                id: userId,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(update_password, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to reset password", "RESET_PASSWORD_FAILED" /* AppErrorCode.FAILEDRESETPASSWORD */);
            await this.sessionRepository.deleteMany({ filter: { userId } });
            return {
                user: update_password.omitPassword(),
            };
        };
        this.resendVerificationEmail = async (email) => {
            const user = await this.userRepository.findOne({ filter: { email } });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User Not Found", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
            (0, appAssert_utils_1.default)(!user.verified, httpStatusCode_1.UNPROCESSABLE_CONTENT, "Email is already verified");
            const recentCode = await this.verificationCodeRepository.countDoc({
                filter: {
                    userId: user._id,
                    type: "email_verification" /* VerificationCodeType.EmailVerification */,
                    createdAt: { $gt: (0, date_utils_1.fiveMinutesAgo)() },
                },
            });
            (0, appAssert_utils_1.default)(recentCode <= 1, httpStatusCode_1.TOO_MANY_REQUESTS, "Too many requests, please try again later");
            const verification_code = await this.verificationCodeRepository.createVerificationCode({
                userId: user._id,
                type: "email_verification" /* VerificationCodeType.EmailVerification */,
                expiresAt: (0, date_utils_1.fifteenMinutesFromNow)(),
            });
            const verification_url = `${env_1.APP_ORIGIN}/email/verify/${verification_code._id}`;
            const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                to: user.email,
                subject: "Verify Your Email Address",
                react: (0, templates_1.VerifyEmailTemplate)({
                    customerName: user.email.split("@")[0],
                    verificationUrl: verification_url,
                }),
            });
            if (error)
                console.error(error);
            return {
                emailSent: true,
            };
        };
    }
    async createCustomerAccount(userData) {
        return this.userBaseService.withTransaction(async (session, registerPostCommit) => {
            const is_existing_user = await this.userRepository.findOne({
                filter: { email: userData.email },
            });
            (0, appAssert_utils_1.default)(!is_existing_user, httpStatusCode_1.CONFLICT, "Email already in use!", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
            const user = await this.userRepository.create({
                email: userData.email,
                password: userData.password,
                role: user_types_1.UserRole.Customer,
            }, session);
            const user_id = user._id;
            const verification_code = await this.verificationCodeRepository.createVerificationCode({
                userId: user_id,
                type: "email_verification" /* VerificationCodeType.EmailVerification */,
                expiresAt: (0, date_utils_1.fifteenMinutesFromNow)(),
            }, session);
            const user_session = await this.sessionRepository.createSession({
                userId: user_id,
                userAgent: userData.userAgent,
            });
            const session_id = user_session._id;
            registerPostCommit(async () => {
                const verification_url = `${env_1.APP_ORIGIN}/email/verify/${verification_code._id}`;
                const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                    to: user.email,
                    subject: "Verify Your Email Address",
                    react: (0, templates_1.VerifyEmailTemplate)({
                        customerName: user.email.split("@")[0],
                        verificationUrl: verification_url,
                    }),
                });
                if (error)
                    console.error(error);
            });
            const refresh_token = (0, jwt_utils_1.signRefreshToken)({
                sessionId: session_id,
            });
            const access_token = (0, jwt_utils_1.signAccessToken)({
                userId: user._id,
                sessionId: session_id,
                role: user.role,
            });
            const created = user
                ? user.createdAt.getTime() === user.updatedAt.getTime()
                : false;
            return {
                user: user.omitPassword(),
                access_token,
                refresh_token,
                created,
            };
        });
    }
    async logOut(accessToken) {
        const { payload } = (0, jwt_utils_1.verifyToken)(accessToken, jwt_utils_1.accessTokenSignOptions.secret);
        if (payload?.sessionId) {
            await this.sessionRepository.deleteById({ id: payload?.sessionId });
        }
        return true;
    }
}
exports.default = AuthService;
