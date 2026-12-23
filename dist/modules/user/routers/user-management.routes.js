"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_middleware_1 = __importDefault(require("../../../middleware/authenticate.middleware"));
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const user_types_1 = require("../types/user.types");
const user_management_controller_1 = __importDefault(require("../controllers/user-management.controller"));
const user_management_services_1 = __importDefault(require("../services/user-management.services"));
const user_repository_1 = __importDefault(require("../repository/user.repository"));
const admin_profile_repository_1 = __importDefault(require("../repository/admin-profile.repository"));
const rider_profile_repository_1 = __importDefault(require("../../../modules/delivery/repository/rider-profile.repository"));
const userManagementRouter = (0, express_1.Router)();
// Initialize repositories
const userRepository = new user_repository_1.default();
const adminProfileRepository = new admin_profile_repository_1.default();
const riderProfileRepository = new rider_profile_repository_1.default();
// Initialize service and controller
const userManagementService = new user_management_services_1.default(userRepository, adminProfileRepository, riderProfileRepository);
const userManagementController = new user_management_controller_1.default(userManagementService);
userManagementRouter.use(authenticate_middleware_1.default);
// Update rider: admins can update any rider, riders only themselves
userManagementRouter.patch("/staff/rider/:userId", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Rider), (req, _res, next) => {
    (0, appAssert_utils_1.default)(req.role === user_types_1.UserRole.Admin ||
        req.userId?.toString() === req.params.userId, httpStatusCode_1.FORBIDDEN, "Forbidden: insufficient permissions");
    next();
}, userManagementController.updateRiderUserController);
// All routes below are admin only
userManagementRouter.use((0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin));
// Get all staff users
userManagementRouter.get("/staff", userManagementController.getAllStaffUsersController);
// Create staff user (unified endpoint)
userManagementRouter.post("/staff", userManagementController.createStaffUserController);
// Create specific user types
userManagementRouter.post("/staff/admin", userManagementController.createAdminUserController);
userManagementRouter.post("/staff/kitchen", userManagementController.createKitchenUserController);
userManagementRouter.post("/staff/rider", userManagementController.createRiderUserController);
// Toggle user active status
userManagementRouter.patch("/staff/:userId/toggle-status", userManagementController.toggleUserStatusController);
// Update staff user
userManagementRouter.patch("/staff/admin/:userId", userManagementController.updateAdminUserController);
// Delete staff user
userManagementRouter.delete("/staff/:userId", userManagementController.deleteStaffUserController);
exports.default = userManagementRouter;
