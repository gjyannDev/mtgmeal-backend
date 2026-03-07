"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const bcrypt_utils_1 = require("../../../utils/bcrypt.utils");
const BaseService_1 = __importDefault(require("../../../shared/BaseService"));
const user_types_1 = require("../types/user.types");
class UserManagementService {
    constructor(userRepository, adminProfileRepository, riderProfileRepository) {
        this.userRepository = userRepository;
        this.adminProfileRepository = adminProfileRepository;
        this.riderProfileRepository = riderProfileRepository;
        /**
         * Create admin user with profile
         */
        this.createAdminUser = async (data) => {
            return this.userCrud.withTransaction(async (session) => {
                // Check if user exists
                const existingUser = await this.userRepository.findOne({
                    filter: { email: data.email },
                });
                (0, appAssert_utils_1.default)(!existingUser, httpStatusCode_1.CONFLICT, "Email already in use", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
                // Create user
                const user = await this.userRepository.create({
                    email: data.email,
                    password: data.password,
                    role: user_types_1.UserRole.Admin,
                    verified: true,
                }, session);
                // Create admin profile
                const profile = await this.adminProfileRepository.create({
                    userId: user._id,
                    ...data.profile,
                    isActive: true,
                }, session);
                return { user: user.omitPassword(), profile };
            });
        };
        /**
         * Create kitchen user with profile
         */
        this.createKitchenUser = async (data) => {
            return this.userCrud.withTransaction(async (session) => {
                // Check if user exists
                const existingUser = await this.userRepository.findOne({
                    filter: { email: data.email },
                });
                (0, appAssert_utils_1.default)(!existingUser, httpStatusCode_1.CONFLICT, "Email already in use", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
                // Create user
                const user = await this.userRepository.create({
                    email: data.email,
                    password: data.password,
                    role: user_types_1.UserRole.Kitchen,
                    verified: true,
                }, session);
                // Create admin profile (same as admin)
                const profile = await this.adminProfileRepository.create({
                    userId: user._id,
                    ...data.profile,
                    isActive: true,
                }, session);
                return { user: user.omitPassword(), profile };
            });
        };
        /**
         * Create rider user with profile
         */
        this.createRiderUser = async (data) => {
            return this.userCrud.withTransaction(async (session) => {
                // Check if user exists
                const existingUser = await this.userRepository.findOne({
                    filter: { email: data.email },
                });
                (0, appAssert_utils_1.default)(!existingUser, httpStatusCode_1.CONFLICT, "Email already in use", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
                // Create user
                const user = await this.userRepository.create({
                    email: data.email,
                    password: data.password,
                    role: user_types_1.UserRole.Rider,
                    verified: true,
                }, session);
                // Create rider profile
                const profile = await this.riderProfileRepository.create({
                    userId: user._id,
                    ...data.profile,
                    isActive: true,
                }, session);
                return { user: user.omitPassword(), profile };
            });
        };
        /**
         * Get all staff users (admin, kitchen, rider)
         */
        this.getAllStaffUsers = async (params) => {
            const { role, isActive, page, limit } = params;
            const skip = (page - 1) * limit;
            // Build filter for staff roles only
            const filter = {
                role: { $in: [user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen, user_types_1.UserRole.Rider] },
            };
            if (role) {
                filter.role = role;
            }
            // Get users
            const [allUsers, total] = await Promise.all([
                this.userRepository.findAllDataInCollection({
                    filter,
                    options: {
                        sort: { createdAt: -1 },
                        lean: true,
                        select: "_id email role verified createdAt updatedAt lastLoginAt",
                    },
                }),
                this.userRepository.countDoc({ filter }),
            ]);
            const users = allUsers.slice(skip, skip + limit);
            // Get profiles for each user
            const usersWithProfiles = await Promise.all(users.map(async (user) => {
                let profile = null;
                if (user.role === user_types_1.UserRole.Rider) {
                    profile = await this.riderProfileRepository.findOne({
                        filter: { userId: user._id },
                        options: { lean: true },
                    });
                }
                else if (user.role === user_types_1.UserRole.Admin ||
                    user.role === user_types_1.UserRole.Kitchen) {
                    profile = await this.adminProfileRepository.findOne({
                        filter: { userId: user._id },
                        options: { lean: true },
                    });
                }
                return {
                    ...user,
                    profile,
                };
            }));
            // Filter by isActive if specified
            const filteredUsers = isActive !== undefined
                ? usersWithProfiles.filter((u) => u.profile?.isActive === isActive)
                : usersWithProfiles;
            return {
                users: filteredUsers,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                },
            };
        };
        /**
         * Toggle user active status
         */
        this.toggleUserStatus = async (userId) => {
            const user = await this.userRepository.findById({ id: userId });
            (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
            if (user.role === user_types_1.UserRole.Rider) {
                const profile = await this.riderProfileRepository.findOne({
                    filter: { userId },
                });
                (0, appAssert_utils_1.default)(profile, httpStatusCode_1.NOT_FOUND, "Rider profile not found");
                await this.riderProfileRepository.updateById({
                    id: String(profile._id),
                    update: { isActive: !profile.isActive },
                    options: { new: true },
                });
                return { isActive: !profile.isActive };
            }
            else if (user.role === user_types_1.UserRole.Admin || user.role === user_types_1.UserRole.Kitchen) {
                const profile = await this.adminProfileRepository.findOne({
                    filter: { userId },
                });
                (0, appAssert_utils_1.default)(profile, httpStatusCode_1.NOT_FOUND, "Admin profile not found");
                await this.adminProfileRepository.updateById({
                    id: String(profile._id),
                    update: { isActive: !profile.isActive },
                    options: { new: true },
                });
                return { isActive: !profile.isActive };
            }
            (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, "Invalid user role");
        };
        /**
         * Update admin or kitchen user
         */
        this.updateAdminUser = async (userId, data) => {
            return this.userCrud.withTransaction(async (session) => {
                const user = await this.userRepository.findById({ id: userId });
                (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
                (0, appAssert_utils_1.default)(user.role === user_types_1.UserRole.Admin || user.role === user_types_1.UserRole.Kitchen, httpStatusCode_1.BAD_REQUEST, "User is not an admin or kitchen user");
                // Update password if provided
                if (data.password) {
                    const hashedPassword = await (0, bcrypt_utils_1.hashValue)(data.password);
                    await this.userRepository.updateById({
                        id: userId,
                        update: { password: hashedPassword },
                        options: { session },
                    });
                }
                // Update email if provided
                if (data.email && data.email !== user.email) {
                    const existingUser = await this.userRepository.findOne({
                        filter: { email: data.email },
                    });
                    (0, appAssert_utils_1.default)(!existingUser, httpStatusCode_1.CONFLICT, "Email already in use", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
                    await this.userRepository.updateById({
                        id: userId,
                        update: { email: data.email },
                        options: { session },
                    });
                }
                // Update profile if provided
                if (data.profile) {
                    const profile = await this.adminProfileRepository.findOne({
                        filter: { userId },
                    });
                    (0, appAssert_utils_1.default)(profile, httpStatusCode_1.NOT_FOUND, "Admin profile not found");
                    await this.adminProfileRepository.updateById({
                        id: String(profile._id),
                        update: data.profile,
                        options: { session },
                    });
                }
                // Get updated user with profile
                const updatedUser = await this.userRepository.findById({ id: userId });
                const updatedProfile = await this.adminProfileRepository.findOne({
                    filter: { userId },
                    options: { lean: true },
                });
                return {
                    user: updatedUser?.omitPassword(),
                    profile: updatedProfile,
                };
            });
        };
        /**
         * Update rider user
         */
        this.updateRiderUser = async (userId, data) => {
            return this.userCrud.withTransaction(async (session) => {
                const user = await this.userRepository.findById({ id: userId });
                (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
                (0, appAssert_utils_1.default)(user.role === user_types_1.UserRole.Rider, httpStatusCode_1.BAD_REQUEST, "User is not a rider");
                // Update password if provided
                if (data.password) {
                    const hashedPassword = await (0, bcrypt_utils_1.hashValue)(data.password);
                    await this.userRepository.updateById({
                        id: userId,
                        update: { password: hashedPassword },
                        options: { session },
                    });
                }
                // Update email if provided
                if (data.email && data.email !== user.email) {
                    const existingUser = await this.userRepository.findOne({
                        filter: { email: data.email },
                    });
                    (0, appAssert_utils_1.default)(!existingUser, httpStatusCode_1.CONFLICT, "Email already in use", "USER_EMAIL_ALREADY_IN_USE" /* AppErrorCode.EmailAlreadyInUse */);
                    await this.userRepository.updateById({
                        id: userId,
                        update: { email: data.email },
                        options: { session },
                    });
                }
                // Update profile if provided
                if (data.profile) {
                    const profile = await this.riderProfileRepository.findOne({
                        filter: { userId },
                    });
                    (0, appAssert_utils_1.default)(profile, httpStatusCode_1.NOT_FOUND, "Rider profile not found");
                    await this.riderProfileRepository.updateById({
                        id: String(profile._id),
                        update: data.profile,
                        options: { session },
                    });
                }
                // Get updated user with profile
                const updatedUser = await this.userRepository.findById({ id: userId });
                const updatedProfile = await this.riderProfileRepository.findOne({
                    filter: { userId },
                    options: { lean: true },
                });
                return {
                    user: updatedUser?.omitPassword(),
                    profile: updatedProfile,
                };
            });
        };
        /**
         * Delete staff user
         */
        this.deleteStaffUser = async (userId) => {
            return this.userCrud.withTransaction(async (session) => {
                const user = await this.userRepository.findById({ id: userId });
                (0, appAssert_utils_1.default)(user, httpStatusCode_1.NOT_FOUND, "User not found");
                (0, appAssert_utils_1.default)(user.role !== user_types_1.UserRole.Customer, httpStatusCode_1.BAD_REQUEST, "Cannot delete customer user through this endpoint");
                // Delete profile first
                if (user.role === user_types_1.UserRole.Rider) {
                    const profile = await this.riderProfileRepository.findOne({
                        filter: { userId },
                    });
                    if (profile) {
                        await this.riderProfileRepository.deleteById({
                            id: String(profile._id),
                            session,
                        });
                    }
                }
                else if (user.role === user_types_1.UserRole.Admin ||
                    user.role === user_types_1.UserRole.Kitchen) {
                    const profile = await this.adminProfileRepository.findOne({
                        filter: { userId },
                    });
                    if (profile) {
                        await this.adminProfileRepository.deleteById({
                            id: String(profile._id),
                            session,
                        });
                    }
                }
                // Delete user
                await this.userRepository.deleteById({ id: userId, session });
                return { message: "User deleted successfully" };
            });
        };
        this.userCrud = new BaseService_1.default(userRepository);
        this.adminProfileCrud = new BaseService_1.default(adminProfileRepository);
        this.riderProfileCrud = new BaseService_1.default(riderProfileRepository);
    }
}
exports.default = UserManagementService;
