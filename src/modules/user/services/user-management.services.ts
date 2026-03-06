import { z } from "zod";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, CONFLICT, NOT_FOUND } from "@/constants/httpStatusCode";
import AppErrorCode from "@/constants/appErrorCode";
import { hashValue } from "@/utils/bcrypt.utils";
import BaseService from "@/shared/BaseService";
import UserRepository from "../repository/user.repository";
import AdminProfileRepository from "../repository/admin-profile.repository";
import RiderProfileRepository from "@/modules/delivery/repository/rider-profile.repository";
import { IUserDocument, UserRole } from "../types/user.types";
import { IAdminProfileDocument } from "../types/admin-profile.types";
import { IRiderProfileDocument } from "@/modules/delivery/types/delivery-task.types";
import {
  CreateAdminUserSchema,
  CreateKitchenUserSchema,
  CreateRiderUserSchema,
} from "../user-management.schema";

type CreateAdminUserParams = z.infer<typeof CreateAdminUserSchema>;
type CreateKitchenUserParams = z.infer<typeof CreateKitchenUserSchema>;
type CreateRiderUserParams = z.infer<typeof CreateRiderUserSchema>;

export default class UserManagementService {
  private readonly userCrud: BaseService<IUserDocument>;
  private readonly adminProfileCrud: BaseService<IAdminProfileDocument>;
  private readonly riderProfileCrud: BaseService<IRiderProfileDocument>;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly adminProfileRepository: AdminProfileRepository,
    private readonly riderProfileRepository: RiderProfileRepository,
  ) {
    this.userCrud = new BaseService<IUserDocument>(userRepository);
    this.adminProfileCrud = new BaseService<IAdminProfileDocument>(
      adminProfileRepository,
    );
    this.riderProfileCrud = new BaseService<IRiderProfileDocument>(
      riderProfileRepository,
    );
  }

  /**
   * Create admin user with profile
   */
  createAdminUser = async (data: CreateAdminUserParams) => {
    return this.userCrud.withTransaction(async (session) => {
      // Check if user exists
      const existingUser = await this.userRepository.findOne({
        filter: { email: data.email },
      });
      appAssert(
        !existingUser,
        CONFLICT,
        "Email already in use",
        AppErrorCode.EmailAlreadyInUse,
      );

      // Create user
      const user = await this.userRepository.create(
        {
          email: data.email,
          password: data.password,
          role: UserRole.Admin,
          verified: true,
        },
        session,
      );

      // Create admin profile
      const profile = await this.adminProfileRepository.create(
        {
          userId: user._id,
          ...data.profile,
          isActive: true,
        },
        session,
      );

      return { user: user.omitPassword(), profile };
    });
  };

  /**
   * Create kitchen user with profile
   */
  createKitchenUser = async (data: CreateKitchenUserParams) => {
    return this.userCrud.withTransaction(async (session) => {
      // Check if user exists
      const existingUser = await this.userRepository.findOne({
        filter: { email: data.email },
      });
      appAssert(
        !existingUser,
        CONFLICT,
        "Email already in use",
        AppErrorCode.EmailAlreadyInUse,
      );

      // Create user
      const user = await this.userRepository.create(
        {
          email: data.email,
          password: data.password,
          role: UserRole.Kitchen,
          verified: true,
        },
        session,
      );

      // Create admin profile (same as admin)
      const profile = await this.adminProfileRepository.create(
        {
          userId: user._id,
          ...data.profile,
          isActive: true,
        },
        session,
      );

      return { user: user.omitPassword(), profile };
    });
  };

  /**
   * Create rider user with profile
   */
  createRiderUser = async (data: CreateRiderUserParams) => {
    return this.userCrud.withTransaction(async (session) => {
      // Check if user exists
      const existingUser = await this.userRepository.findOne({
        filter: { email: data.email },
      });
      appAssert(
        !existingUser,
        CONFLICT,
        "Email already in use",
        AppErrorCode.EmailAlreadyInUse,
      );

      // Create user
      const user = await this.userRepository.create(
        {
          email: data.email,
          password: data.password,
          role: UserRole.Rider,
          verified: true,
        },
        session,
      );

      // Create rider profile
      const profile = await this.riderProfileRepository.create(
        {
          userId: user._id,
          ...data.profile,
          isActive: true,
        },
        session,
      );

      return { user: user.omitPassword(), profile };
    });
  };

  /**
   * Get all staff users (admin, kitchen, rider)
   */
  getAllStaffUsers = async (params: {
    role?: UserRole;
    isActive?: boolean;
    page: number;
    limit: number;
  }) => {
    const { role, isActive, page, limit } = params;
    const skip = (page - 1) * limit;

    // Build filter for staff roles only
    const filter: Record<string, unknown> = {
      role: { $in: [UserRole.Admin, UserRole.Kitchen, UserRole.Rider] },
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
    const usersWithProfiles = await Promise.all(
      users.map(async (user) => {
        let profile = null;

        if (user.role === UserRole.Rider) {
          profile = await this.riderProfileRepository.findOne({
            filter: { userId: user._id },
            options: { lean: true },
          });
        } else if (
          user.role === UserRole.Admin ||
          user.role === UserRole.Kitchen
        ) {
          profile = await this.adminProfileRepository.findOne({
            filter: { userId: user._id },
            options: { lean: true },
          });
        }

        return {
          ...user,
          profile,
        };
      }),
    );

    // Filter by isActive if specified
    const filteredUsers =
      isActive !== undefined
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
  toggleUserStatus = async (userId: string) => {
    const user = await this.userRepository.findById({ id: userId });
    appAssert(user, NOT_FOUND, "User not found");

    if (user.role === UserRole.Rider) {
      const profile = await this.riderProfileRepository.findOne({
        filter: { userId },
      });
      appAssert(profile, NOT_FOUND, "Rider profile not found");

      await this.riderProfileRepository.updateById({
        id: String(profile._id),
        update: { isActive: !profile.isActive },
        options: { new: true },
      });

      return { isActive: !profile.isActive };
    } else if (user.role === UserRole.Admin || user.role === UserRole.Kitchen) {
      const profile = await this.adminProfileRepository.findOne({
        filter: { userId },
      });
      appAssert(profile, NOT_FOUND, "Admin profile not found");

      await this.adminProfileRepository.updateById({
        id: String(profile._id),
        update: { isActive: !profile.isActive },
        options: { new: true },
      });

      return { isActive: !profile.isActive };
    }

    appAssert(false, BAD_REQUEST, "Invalid user role");
  };

  /**
   * Update admin or kitchen user
   */
  updateAdminUser = async (
    userId: string,
    data: {
      email?: string;
      password?: string;
      profile?: Partial<z.infer<typeof CreateAdminUserSchema>["profile"]>;
    },
  ) => {
    return this.userCrud.withTransaction(async (session) => {
      const user = await this.userRepository.findById({ id: userId });
      appAssert(user, NOT_FOUND, "User not found");
      appAssert(
        user.role === UserRole.Admin || user.role === UserRole.Kitchen,
        BAD_REQUEST,
        "User is not an admin or kitchen user",
      );

      // Update password if provided
      if (data.password) {
        const hashedPassword = await hashValue(data.password);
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
        appAssert(
          !existingUser,
          CONFLICT,
          "Email already in use",
          AppErrorCode.EmailAlreadyInUse,
        );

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
        appAssert(profile, NOT_FOUND, "Admin profile not found");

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
  updateRiderUser = async (
    userId: string,
    data: {
      email?: string;
      password?: string;
      profile?: Partial<z.infer<typeof CreateRiderUserSchema>["profile"]>;
    },
  ) => {
    return this.userCrud.withTransaction(async (session) => {
      const user = await this.userRepository.findById({ id: userId });
      appAssert(user, NOT_FOUND, "User not found");
      appAssert(
        user.role === UserRole.Rider,
        BAD_REQUEST,
        "User is not a rider",
      );

      // Update password if provided
      if (data.password) {
        const hashedPassword = await hashValue(data.password);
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
        appAssert(
          !existingUser,
          CONFLICT,
          "Email already in use",
          AppErrorCode.EmailAlreadyInUse,
        );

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
        appAssert(profile, NOT_FOUND, "Rider profile not found");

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
  deleteStaffUser = async (userId: string) => {
    return this.userCrud.withTransaction(async (session) => {
      const user = await this.userRepository.findById({ id: userId });
      appAssert(user, NOT_FOUND, "User not found");
      appAssert(
        user.role !== UserRole.Customer,
        BAD_REQUEST,
        "Cannot delete customer user through this endpoint",
      );

      // Delete profile first
      if (user.role === UserRole.Rider) {
        const profile = await this.riderProfileRepository.findOne({
          filter: { userId },
        });
        if (profile) {
          await this.riderProfileRepository.deleteById({
            id: String(profile._id),
            session,
          });
        }
      } else if (
        user.role === UserRole.Admin ||
        user.role === UserRole.Kitchen
      ) {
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
}
