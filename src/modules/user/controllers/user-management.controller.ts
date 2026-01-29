import catchErrors from "@/utils/catchError.utils";
import response from "@/utils/response.utils";
import UserManagementService from "../services/user-management.services";
import {
  CreateAdminUserSchema,
  CreateKitchenUserSchema,
  CreateRiderUserSchema,
  GetStaffUsersQuerySchema,
  UpdateAdminUserSchema,
  UpdateRiderUserSchema,
} from "../user-management.schema";
import appAssert from "@/utils/appAssert.utils";
import { BAD_REQUEST, NOT_FOUND } from "@/constants/httpStatusCode";
import { UserRole } from "../types/user.types";

export default class UserManagementController {
  constructor(private readonly userManagementService: UserManagementService) {}

  createAdminUserController = catchErrors(async (req, res) => {
    const result = CreateAdminUserSchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request data");

    const data = await this.userManagementService.createAdminUser(result.data);
    return response.created(res, data, "Admin user created successfully");
  });

  createKitchenUserController = catchErrors(async (req, res) => {
    const result = CreateKitchenUserSchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request data");

    const data = await this.userManagementService.createKitchenUser(
      result.data,
    );
    return response.created(res, data, "Kitchen user created successfully");
  });

  createRiderUserController = catchErrors(async (req, res) => {
    const result = CreateRiderUserSchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request data");

    const data = await this.userManagementService.createRiderUser(result.data);
    return response.created(res, data, "Rider user created successfully");
  });

  createStaffUserController = catchErrors(async (req, res) => {
    const { role } = req.body;

    if (role === UserRole.Admin) {
      const result = CreateAdminUserSchema.safeParse(req.body);
      appAssert(result.success, BAD_REQUEST, "Invalid request data");
      const data = await this.userManagementService.createAdminUser(
        result.data,
      );
      return response.created(res, data, "Admin user created successfully");
    }

    if (role === UserRole.Kitchen) {
      const result = CreateKitchenUserSchema.safeParse(req.body);
      appAssert(result.success, BAD_REQUEST, "Invalid request data");
      const data = await this.userManagementService.createKitchenUser(
        result.data,
      );
      return response.created(res, data, "Kitchen user created successfully");
    }

    if (role === UserRole.Rider) {
      const result = CreateRiderUserSchema.safeParse(req.body);
      appAssert(result.success, BAD_REQUEST, "Invalid request data");
      const data = await this.userManagementService.createRiderUser(
        result.data,
      );
      return response.created(res, data, "Rider user created successfully");
    }

    appAssert(false, BAD_REQUEST, "Invalid role");
  });

  getAllStaffUsersController = catchErrors(async (req, res) => {
    const result = GetStaffUsersQuerySchema.safeParse(req.query);
    appAssert(result.success, BAD_REQUEST, "Invalid query parameters");

    const data = await this.userManagementService.getAllStaffUsers(result.data);
    return response.ok(res, data);
  });

  toggleUserStatusController = catchErrors(async (req, res) => {
    const userId = req.params.userId as string;
    appAssert(userId, NOT_FOUND, "User ID is required");

    const data = await this.userManagementService.toggleUserStatus(userId);
    return response.ok(res, data, "User status updated successfully");
  });

  updateAdminUserController = catchErrors(async (req, res) => {
    const userId = req.params.userId as string;
    appAssert(userId, NOT_FOUND, "User ID is required");

    const result = UpdateAdminUserSchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request data");

    const data = await this.userManagementService.updateAdminUser(
      userId,
      result.data,
    );
    return response.ok(res, data, "User updated successfully");
  });

  updateRiderUserController = catchErrors(async (req, res) => {
    const userId = req.params.userId as string;
    appAssert(userId, NOT_FOUND, "User ID is required");

    const result = UpdateRiderUserSchema.safeParse(req.body);
    appAssert(result.success, BAD_REQUEST, "Invalid request data");

    const data = await this.userManagementService.updateRiderUser(
      userId,
      result.data,
    );
    return response.ok(res, data, "Rider updated successfully");
  });

  deleteStaffUserController = catchErrors(async (req, res) => {
    const userId = req.params.userId as string;
    appAssert(userId, NOT_FOUND, "User ID is required");

    const data = await this.userManagementService.deleteStaffUser(userId);
    return response.ok(res, data, "User deleted successfully");
  });
}
