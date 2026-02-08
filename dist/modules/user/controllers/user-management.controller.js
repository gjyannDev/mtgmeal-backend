"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchError_utils_1 = __importDefault(require("../../../utils/catchError.utils"));
const response_utils_1 = __importDefault(require("../../../utils/response.utils"));
const user_management_schema_1 = require("../user-management.schema");
const appAssert_utils_1 = __importDefault(require("../../../utils/appAssert.utils"));
const httpStatusCode_1 = require("../../../constants/httpStatusCode");
const user_types_1 = require("../types/user.types");
class UserManagementController {
    constructor(userManagementService) {
        this.userManagementService = userManagementService;
        this.createAdminUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = user_management_schema_1.CreateAdminUserSchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
            const data = await this.userManagementService.createAdminUser(result.data);
            return response_utils_1.default.created(res, data, "Admin user created successfully");
        });
        this.createKitchenUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = user_management_schema_1.CreateKitchenUserSchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
            const data = await this.userManagementService.createKitchenUser(result.data);
            return response_utils_1.default.created(res, data, "Kitchen user created successfully");
        });
        this.createRiderUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = user_management_schema_1.CreateRiderUserSchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
            const data = await this.userManagementService.createRiderUser(result.data);
            return response_utils_1.default.created(res, data, "Rider user created successfully");
        });
        this.createStaffUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const { role } = req.body;
            if (role === user_types_1.UserRole.Admin) {
                const result = user_management_schema_1.CreateAdminUserSchema.safeParse(req.body);
                (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
                const data = await this.userManagementService.createAdminUser(result.data);
                return response_utils_1.default.created(res, data, "Admin user created successfully");
            }
            if (role === user_types_1.UserRole.Kitchen) {
                const result = user_management_schema_1.CreateKitchenUserSchema.safeParse(req.body);
                (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
                const data = await this.userManagementService.createKitchenUser(result.data);
                return response_utils_1.default.created(res, data, "Kitchen user created successfully");
            }
            if (role === user_types_1.UserRole.Rider) {
                const result = user_management_schema_1.CreateRiderUserSchema.safeParse(req.body);
                (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
                const data = await this.userManagementService.createRiderUser(result.data);
                return response_utils_1.default.created(res, data, "Rider user created successfully");
            }
            (0, appAssert_utils_1.default)(false, httpStatusCode_1.BAD_REQUEST, "Invalid role");
        });
        this.getAllStaffUsersController = (0, catchError_utils_1.default)(async (req, res) => {
            const result = user_management_schema_1.GetStaffUsersQuerySchema.safeParse(req.query);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid query parameters");
            const data = await this.userManagementService.getAllStaffUsers(result.data);
            return response_utils_1.default.ok(res, data);
        });
        this.toggleUserStatusController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.params.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "User ID is required");
            const data = await this.userManagementService.toggleUserStatus(userId);
            return response_utils_1.default.ok(res, data, "User status updated successfully");
        });
        this.updateAdminUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.params.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "User ID is required");
            const result = user_management_schema_1.UpdateAdminUserSchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
            const data = await this.userManagementService.updateAdminUser(userId, result.data);
            return response_utils_1.default.ok(res, data, "User updated successfully");
        });
        this.updateRiderUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.params.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "User ID is required");
            const result = user_management_schema_1.UpdateRiderUserSchema.safeParse(req.body);
            (0, appAssert_utils_1.default)(result.success, httpStatusCode_1.BAD_REQUEST, "Invalid request data");
            const data = await this.userManagementService.updateRiderUser(userId, result.data);
            return response_utils_1.default.ok(res, data, "Rider updated successfully");
        });
        this.deleteStaffUserController = (0, catchError_utils_1.default)(async (req, res) => {
            const userId = req.params.userId;
            (0, appAssert_utils_1.default)(userId, httpStatusCode_1.NOT_FOUND, "User ID is required");
            const data = await this.userManagementService.deleteStaffUser(userId);
            return response_utils_1.default.ok(res, data, "User deleted successfully");
        });
    }
}
exports.default = UserManagementController;
