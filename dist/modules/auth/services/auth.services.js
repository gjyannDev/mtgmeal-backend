"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = require("crypto");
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
const pending_signup_repository_1 = __importDefault(require("../repository/pending-signup.repository"));
const email_services_1 = require("../../../emails/email.services");
const templates_1 = require("../../../emails/templates");
const otp_utils_1 = require("../utils/otp.utils");
const security_logger_1 = require("../../../utils/security-logger");
const admin_profile_model_1 = __importDefault(require("../../../modules/user/models/admin-profile.model"));
const rider_profile_model_1 = __importDefault(require("../../../modules/delivery/models/rider-profile.model"));
const subscription_model_1 = __importDefault(require("../../../modules/orders/models/subscription.model"));
const order_model_1 = __importDefault(require("../../../modules/orders/models/order.model"));
const orders_types_1 = require("../../../modules/orders/types/orders.types");
const MAX_OTP_ATTEMPTS = 5;
class AuthService {
    constructor(userRepository = new user_repository_1.default(), verificationCodeRepository = new verification_repository_1.default(), sessionRepository = new session_repository_1.default(), pendingSignupRepository = new pending_signup_repository_1.default()) {
        this.userRepository = userRepository;
        this.verificationCodeRepository = verificationCodeRepository;
        this.sessionRepository = sessionRepository;
        this.pendingSignupRepository = pendingSignupRepository;
        this.userBaseService = new BaseService_1.default(new user_repository_1.default());
        this.pendingSignupBaseService = new BaseService_1.default(new pending_signup_repository_1.default());
        this.signInAccount = async (userData, options = {}) => {
            const email = userData.email;
            const filter = {
                email,
            };
            const user = await this.userRepository.findOne({ filter });
            if (!user) {
                (0, security_logger_1.logFailedLogin)(email, "User not found");
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.UNAUTHORIZED, "Invalid email or password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            }
            const user_id = user._id;
            if (options.allowedRoles && options.allowedRoles.length > 0) {
                const is_role_allowed = options.allowedRoles.includes(user.role);
                if (!is_role_allowed) {
                    (0, security_logger_1.logFailedLogin)(email, "Role not allowed");
                    (0, appAssert_utils_1.default)(false, httpStatusCode_1.UNAUTHORIZED, "Invalid email or password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
                }
            }
            // Block sign-in for anonymized (deleted) accounts
            if (user.isAnonymized) {
                (0, security_logger_1.logFailedLogin)(email, "Anonymized account");
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.UNAUTHORIZED, "This account has been deleted.", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            }
            const isPasswordMatch = await user.comparePassword(userData.password);
            if (!isPasswordMatch) {
                (0, security_logger_1.logFailedLogin)(email, "Invalid password");
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.UNAUTHORIZED, "Invalid email or password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            }
            // Check if user account is deactivated
            if (user.role === user_types_1.UserRole.Admin || user.role === user_types_1.UserRole.Kitchen) {
                const profile = await admin_profile_model_1.default.findOne({ userId: user._id });
                if (profile && !profile.isActive) {
                    (0, security_logger_1.logFailedLogin)(email, "Account deactivated");
                    (0, appAssert_utils_1.default)(false, httpStatusCode_1.FORBIDDEN, "Your account has been deactivated. Please contact the administrator.", "INSUFFICIENT_PERMISSION" /* AppErrorCode.ForbiddenResource */);
                }
            }
            else if (user.role === user_types_1.UserRole.Rider) {
                const profile = await rider_profile_model_1.default.findOne({ userId: user._id });
                if (profile && !profile.isActive) {
                    (0, security_logger_1.logFailedLogin)(email, "Account deactivated");
                    (0, appAssert_utils_1.default)(false, httpStatusCode_1.FORBIDDEN, "Your account has been deactivated. Please contact the administrator.", "INSUFFICIENT_PERMISSION" /* AppErrorCode.ForbiddenResource */);
                }
            }
            // Update last login timestamp
            await this.userRepository.updateById({
                id: String(user_id),
                update: { lastLoginAt: new Date() },
            });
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
        this.verifyEmail = async ({ email, code, userAgent }) => {
            // Find the pending signup by email
            const pending_signup = await this.pendingSignupRepository.findOne({
                filter: { email },
            });
            (0, appAssert_utils_1.default)(pending_signup, httpStatusCode_1.NOT_FOUND, "No pending signup found for this email. Please sign up again.", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            // Find the verification code for this pending signup
            const valid_code = await this.verificationCodeRepository.findOne({
                filter: {
                    userId: pending_signup._id,
                    type: "email_verification" /* VerificationCodeType.EmailVerification */,
                    expiresAt: { $gt: new Date() },
                },
            });
            (0, appAssert_utils_1.default)(valid_code, httpStatusCode_1.NOT_FOUND, "Verification code expired. Please request a new one.", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            // Check brute-force attempt limit
            (0, appAssert_utils_1.default)((valid_code.attempts ?? 0) < MAX_OTP_ATTEMPTS, httpStatusCode_1.TOO_MANY_REQUESTS, "Too many failed attempts. Please request a new code.");
            // Compare submitted OTP against stored hash
            const is_valid_otp = await (0, bcrypt_utils_1.compareValue)(code, valid_code.code);
            if (!is_valid_otp) {
                // Increment attempt counter
                await this.verificationCodeRepository.findByIdAndUpdate({
                    id: valid_code._id,
                    update: { $inc: { attempts: 1 } },
                    options: { new: true },
                });
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, "Invalid verification code. Please try again.", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            }
            // Create the real user account using findOneAndUpdate with upsert
            // to bypass the pre('save') password hash hook (password is already hashed)
            const new_user = await user_model_1.default.findOneAndUpdate({ email: pending_signup.email }, {
                $setOnInsert: {
                    email: pending_signup.email,
                    password: pending_signup.password,
                    role: pending_signup.role,
                    verified: true,
                },
            }, { upsert: true, new: true });
            (0, appAssert_utils_1.default)(new_user, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to create account", "EMAIL_VERIFICATION_FAILED" /* AppErrorCode.FAILEDEMAILVERIFICATION */);
            // Cleanup: delete pending signup and verification code
            await this.pendingSignupRepository.deleteById({ id: pending_signup._id });
            await this.verificationCodeRepository.deleteById({ id: valid_code._id });
            // Create session and generate tokens to automatically sign in the user
            const user_session = await this.sessionRepository.createSession({
                userId: new_user._id,
                userAgent: userAgent || "unknown",
            });
            const session_id = user_session._id;
            const refresh_token = (0, jwt_utils_1.signRefreshToken)({
                sessionId: session_id,
            });
            const access_token = (0, jwt_utils_1.signAccessToken)({
                userId: new_user._id,
                sessionId: session_id,
                role: new_user.role,
            });
            return {
                user: new_user.omitPassword(),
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
                // Generate OTP and hash it for storage
                const otp = (0, otp_utils_1.generateOTP)();
                const hashedOTP = await (0, bcrypt_utils_1.hashValue)(otp);
                // Delete old password reset codes for this user
                await this.verificationCodeRepository.deleteMany({
                    filter: {
                        userId: user._id,
                        type: "password_reset" /* VerificationCodeType.PasswordReset */,
                    },
                });
                await this.verificationCodeRepository.createVerificationCode({
                    userId: user._id,
                    type: "password_reset" /* VerificationCodeType.PasswordReset */,
                    code: hashedOTP,
                    expiresAt: (0, date_utils_1.fifteenMinutesFromNow)(),
                });
                const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                    to: user.email,
                    subject: "Your MTG Meal Password Reset Code",
                    react: (0, templates_1.PasswordResetTemplate)({
                        customerName: user.email.split("@")[0],
                        otpCode: otp,
                    }),
                });
                (0, appAssert_utils_1.default)(data?.id, httpStatusCode_1.INTERNAL_SERVER_ERROR, `${error?.name} - ${error?.message}`);
                return {
                    emailSent: true,
                    emailId: data?.id,
                };
            }
            catch (error) {
                console.error("SendPasswordResetError: ", error.message);
                return {};
            }
        };
        this.resetPassword = async (params) => {
            // Find user by email
            const user = await this.userRepository.findOne({
                filter: { email: params.email },
            });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User Not Found", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
            // Find valid verification code for this user
            const valid_code = await this.verificationCodeRepository.findOne({
                filter: {
                    userId: user._id,
                    type: "password_reset" /* VerificationCodeType.PasswordReset */,
                    expiresAt: { $gt: new Date() },
                },
            });
            (0, appAssert_utils_1.default)(valid_code, httpStatusCode_1.NOT_FOUND, "Verification code expired. Please request a new one.", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            // Check brute-force attempt limit
            (0, appAssert_utils_1.default)((valid_code.attempts ?? 0) < MAX_OTP_ATTEMPTS, httpStatusCode_1.TOO_MANY_REQUESTS, "Too many failed attempts. Please request a new code.");
            // Compare submitted OTP against stored hash
            const is_valid_otp = await (0, bcrypt_utils_1.compareValue)(params.code, valid_code.code);
            if (!is_valid_otp) {
                // Increment attempt counter
                await this.verificationCodeRepository.findByIdAndUpdate({
                    id: valid_code._id,
                    update: { $inc: { attempts: 1 } },
                    options: { new: true },
                });
                (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, "Invalid verification code. Please try again.", "INVALID_EXPIRED_VERIFICATION_CODE" /* AppErrorCode.INVALIDVERIFICATIONCODE */);
            }
            const update = { password: await (0, bcrypt_utils_1.hashValue)(params.password) };
            const options = { new: true };
            const update_password = await this.userRepository.findByIdAndUpdate({
                id: user._id,
                update,
                options,
            });
            (0, appAssert_utils_1.default)(update_password, httpStatusCode_1.INTERNAL_SERVER_ERROR, "Failed to reset password", "RESET_PASSWORD_FAILED" /* AppErrorCode.FAILEDRESETPASSWORD */);
            await this.verificationCodeRepository.deleteById({ id: valid_code._id });
            await this.sessionRepository.deleteMany({ filter: { userId: user._id } });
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
            // Look up pending signup instead of user
            const pending_signup = await this.pendingSignupRepository.findOne({
                filter: { email },
            });
            (0, appAssert_utils_1.default)(pending_signup, httpStatusCode_1.NOT_FOUND, "No pending signup found. Please sign up again.");
            // Rate-limit: max 1 code in last 5 minutes
            const recentCode = await this.verificationCodeRepository.countDoc({
                filter: {
                    userId: pending_signup._id,
                    type: "email_verification" /* VerificationCodeType.EmailVerification */,
                    createdAt: { $gt: (0, date_utils_1.fiveMinutesAgo)() },
                },
            });
            (0, appAssert_utils_1.default)(recentCode <= 1, httpStatusCode_1.TOO_MANY_REQUESTS, "Too many requests, please try again later");
            // Generate new OTP and hash it
            const otp = (0, otp_utils_1.generateOTP)();
            const hashedOTP = await (0, bcrypt_utils_1.hashValue)(otp);
            // Delete old verification codes for this pending signup
            await this.verificationCodeRepository.deleteMany({
                filter: {
                    userId: pending_signup._id,
                    type: "email_verification" /* VerificationCodeType.EmailVerification */,
                },
            });
            await this.verificationCodeRepository.createVerificationCode({
                userId: pending_signup._id,
                type: "email_verification" /* VerificationCodeType.EmailVerification */,
                code: hashedOTP,
                expiresAt: (0, date_utils_1.fifteenMinutesFromNow)(),
            });
            const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                to: pending_signup.email,
                subject: "Your MTG Meal Verification Code",
                react: (0, templates_1.VerifyOTPTemplate)({
                    customerName: pending_signup.email.split("@")[0],
                    otpCode: otp,
                }),
            });
            if (error)
                console.error(error);
            return {
                emailSent: true,
            };
        };
        this.deleteCustomerAccount = async (userId, password) => {
            const user = await this.userRepository.findById({ id: userId });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found", "USER_NOT_FOUND" /* AppErrorCode.UserNotFound */);
            (0, appAssert_utils_1.default)(user.role === user_types_1.UserRole.Customer, httpStatusCode_1.BAD_REQUEST, "Only customer accounts can be deleted through this endpoint");
            (0, appAssert_utils_1.default)(!user.isAnonymized, httpStatusCode_1.BAD_REQUEST, "This account has already been deleted");
            // Block during business hours (8am–8pm PHT / UTC+8)
            const nowPHT = new Date(Date.now() + 8 * 60 * 60 * 1000);
            const phtHour = nowPHT.getUTCHours();
            (0, appAssert_utils_1.default)(!(phtHour >= 8 && phtHour < 20), httpStatusCode_1.BAD_REQUEST, "Account deletion is only available outside business hours (8pm–8am PHT)");
            // Block if any orders are currently being prepared or in delivery
            const blockingOrderCount = await order_model_1.default.countDocuments({
                userId: user._id,
                orderStatus: {
                    $in: [
                        orders_types_1.OrderStatus.InKitchen,
                        orders_types_1.OrderStatus.Prepared,
                        orders_types_1.OrderStatus.Assigned,
                        orders_types_1.OrderStatus.OutForDelivery,
                    ],
                },
            });
            (0, appAssert_utils_1.default)(blockingOrderCount === 0, httpStatusCode_1.BAD_REQUEST, "You have orders currently being prepared or delivered. Please wait until they are completed.");
            const isPasswordMatch = await user.comparePassword(password);
            (0, appAssert_utils_1.default)(isPasswordMatch, httpStatusCode_1.UNAUTHORIZED, "Incorrect password", "AUTH_INVALID_EMAIL_PASSWORD" /* AppErrorCode.InvalidEmailPassword */);
            await this.userBaseService.withTransaction(async (session) => {
                // Anonymize user record (keep for FK integrity with sale transactions/orders)
                await this.userRepository.findByIdAndUpdate({
                    id: userId,
                    update: {
                        email: `deleted_${userId}@deleted.com`,
                        password: await (0, bcrypt_utils_1.hashValue)((0, crypto_1.randomUUID)()),
                        healthProfile: null,
                        onboardingCompleted: false,
                        isAnonymized: true,
                    },
                    options: { session },
                });
                // Cancel all active subscriptions
                await subscription_model_1.default.updateMany({ userId: user._id, subscriptionStatus: orders_types_1.SubscriptionStatus.Active }, { $set: { subscriptionStatus: orders_types_1.SubscriptionStatus.Cancelled } }, { session });
                // Cancel all orders that have not yet been delivered or picked up
                // Keeps: delivered, picked_up, on_hold, cancelled — needed for order history
                await order_model_1.default.updateMany({
                    userId: user._id,
                    orderStatus: {
                        $in: [
                            orders_types_1.OrderStatus.Scheduled,
                            orders_types_1.OrderStatus.InKitchen,
                            orders_types_1.OrderStatus.Prepared,
                            orders_types_1.OrderStatus.Assigned,
                            orders_types_1.OrderStatus.OutForDelivery,
                        ],
                    },
                }, { $set: { orderStatus: orders_types_1.OrderStatus.Cancelled } }, { session });
                // Delete all sessions (forces immediate logout from all devices)
                await this.sessionRepository.deleteMany({
                    filter: { userId: user._id },
                    session,
                });
            });
            return { message: "Account deleted successfully" };
        };
        this.getDeleteAccountPreCheck = async (userId) => {
            // Business hours check (PHT = UTC+8)
            const nowPHT = new Date(Date.now() + 8 * 60 * 60 * 1000);
            const phtHour = nowPHT.getUTCHours();
            const blockedByBusinessHours = phtHour >= 8 && phtHour < 20;
            // Count orders that would block deletion (currently in-progress)
            const blockingOrderCount = await order_model_1.default.countDocuments({
                userId,
                orderStatus: {
                    $in: [
                        orders_types_1.OrderStatus.InKitchen,
                        orders_types_1.OrderStatus.Prepared,
                        orders_types_1.OrderStatus.Assigned,
                        orders_types_1.OrderStatus.OutForDelivery,
                    ],
                },
            });
            const blockedByActiveOrders = blockingOrderCount > 0;
            // Count active subscriptions (informational — non-blocking)
            const activeSubscriptionCount = await subscription_model_1.default.countDocuments({
                userId,
                subscriptionStatus: orders_types_1.SubscriptionStatus.Active,
            });
            // Count upcoming scheduled orders (informational — non-blocking)
            const upcomingOrderCount = await order_model_1.default.countDocuments({
                userId,
                orderStatus: orders_types_1.OrderStatus.Scheduled,
            });
            const canDelete = !blockedByBusinessHours && !blockedByActiveOrders;
            return {
                canDelete,
                blockedByActiveOrders,
                blockedByBusinessHours,
                blockingOrderCount,
                activeSubscriptionCount,
                upcomingOrderCount,
            };
        };
    }
    async createCustomerAccount(userData) {
        await this.userBaseService.withTransaction(async (session, registerPostCommit) => {
            // Check if email is already taken by a verified user
            const is_existing_user = await this.userRepository.findOne({
                filter: { email: userData.email },
            });
            (0, appAssert_utils_1.default)(!is_existing_user, httpStatusCode_1.CONFLICT, "Email already in use!", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
            // Delete any existing pending signup for this email (allows re-signup)
            await this.pendingSignupRepository.deleteMany({
                filter: { email: userData.email },
                session,
            });
            // Hash password before storing in pending signup
            const hashedPassword = await (0, bcrypt_utils_1.hashValue)(userData.password);
            // Create pending signup instead of real user
            const pending_signup = await this.pendingSignupRepository.createPendingSignup({
                email: userData.email,
                password: hashedPassword,
                role: user_types_1.UserRole.Customer,
                expiresAt: (0, date_utils_1.twentyFourHoursFromNow)(),
            }, session);
            // Generate OTP and hash it for storage
            const otp = (0, otp_utils_1.generateOTP)();
            const hashedOTP = await (0, bcrypt_utils_1.hashValue)(otp);
            // Delete any existing verification codes for this pending signup
            await this.verificationCodeRepository.deleteMany({
                filter: {
                    userId: pending_signup._id,
                    type: "email_verification" /* VerificationCodeType.EmailVerification */,
                },
                session,
            });
            await this.verificationCodeRepository.createVerificationCode({
                userId: pending_signup._id,
                type: "email_verification" /* VerificationCodeType.EmailVerification */,
                code: hashedOTP,
                expiresAt: (0, date_utils_1.fifteenMinutesFromNow)(),
            }, session);
            registerPostCommit(async () => {
                const { data, error } = await (0, email_services_1.sendEmailWithReact)({
                    to: userData.email,
                    subject: "Your MTG Meal Verification Code",
                    react: (0, templates_1.VerifyOTPTemplate)({
                        customerName: userData.email.split("@")[0],
                        otpCode: otp,
                    }),
                });
                if (error)
                    console.error(error);
            });
        });
        // Return outside withTransaction — MongoDB driver v4 may not
        // propagate the callback's return value, so we build the
        // response independently to avoid a TypeError in the controller.
        return {
            message: "Verification code sent to your email",
            email: userData.email,
        };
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
