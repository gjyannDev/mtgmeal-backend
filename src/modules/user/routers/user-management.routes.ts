import { Router } from "express";
import authenticate from "@/middleware/authenticate.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { FORBIDDEN } from "@/constants/httpStatusCode";
import appAssert from "@/utils/appAssert.utils";
import { UserRole } from "../types/user.types";
import UserManagementController from "../controllers/user-management.controller";
import UserManagementService from "../services/user-management.services";
import UserRepository from "../repository/user.repository";
import AdminProfileRepository from "../repository/admin-profile.repository";
import RiderProfileRepository from "@/modules/delivery/repository/rider-profile.repository";

const userManagementRouter = Router();

// Initialize repositories
const userRepository = new UserRepository();
const adminProfileRepository = new AdminProfileRepository();
const riderProfileRepository = new RiderProfileRepository();

// Initialize service and controller
const userManagementService = new UserManagementService(
  userRepository,
  adminProfileRepository,
  riderProfileRepository,
);
const userManagementController = new UserManagementController(
  userManagementService,
);

userManagementRouter.use(authenticate);

// Update rider: admins can update any rider, riders only themselves
userManagementRouter.patch(
  "/staff/rider/:userId",
  requireRole(UserRole.Admin, UserRole.Rider),
  (req, _res, next) => {
    appAssert(
      req.role === UserRole.Admin ||
        req.userId?.toString() === req.params.userId,
      FORBIDDEN,
      "Forbidden: insufficient permissions",
    );
    next();
  },
  userManagementController.updateRiderUserController,
);

// All routes below are admin only
userManagementRouter.use(requireRole(UserRole.Admin));

// Get all staff users
userManagementRouter.get(
  "/staff",
  userManagementController.getAllStaffUsersController,
);

// Create staff user (unified endpoint)
userManagementRouter.post(
  "/staff",
  userManagementController.createStaffUserController,
);

// Create specific user types
userManagementRouter.post(
  "/staff/admin",
  userManagementController.createAdminUserController,
);

userManagementRouter.post(
  "/staff/kitchen",
  userManagementController.createKitchenUserController,
);

userManagementRouter.post(
  "/staff/rider",
  userManagementController.createRiderUserController,
);

// Toggle user active status
userManagementRouter.patch(
  "/staff/:userId/toggle-status",
  userManagementController.toggleUserStatusController,
);

// Update staff user
userManagementRouter.patch(
  "/staff/admin/:userId",
  userManagementController.updateAdminUserController,
);


// Delete staff user
userManagementRouter.delete(
  "/staff/:userId",
  userManagementController.deleteStaffUserController,
);

export default userManagementRouter;
