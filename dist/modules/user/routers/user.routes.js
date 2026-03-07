"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = __importDefault(require("../controllers/user.controller"));
const user_services_1 = __importDefault(require("../services/user.services"));
const user_repository_1 = __importDefault(require("../../../modules/user/repository/user.repository"));
const delivery_area_repository_1 = __importDefault(require("../../../modules/user/repository/delivery-area.repository"));
const address_repository_1 = __importDefault(require("../../../modules/user/repository/address.repository"));
const validate_request_middleware_1 = require("../../../middleware/validate-request.middleware");
const requireRole_middleware_1 = require("../../../middleware/requireRole.middleware");
const user_types_1 = require("../../../modules/user/types/user.types");
const common_schema_1 = require("../../../shared/schema/common.schema");
const user_schema_1 = require("../../../modules/user/user.schema");
const userRouter = (0, express_1.Router)();
const userRepository = new user_repository_1.default();
const deliveryAreaRepository = new delivery_area_repository_1.default();
const addressRepository = new address_repository_1.default();
const userService = new user_services_1.default(userRepository, addressRepository, deliveryAreaRepository);
const userController = new user_controller_1.default(userService);
userRouter.get("/", userController.getUserController);
userRouter.get("/get-all-address", userController.getAddressesController);
userRouter.get("/get-address", userController.getDefaultAddressByIdController);
userRouter.post("/post-address", userController.createAddressController);
userRouter.patch("/set-default-address/:addressId", userController.setDefaultAddressController);
userRouter.get("/get-all-area", userController.getAllDeliveryAreaController);
userRouter.post("/post-area", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), userController.createDeliveryAreaController);
userRouter.patch("/address/:addressId", (0, validate_request_middleware_1.validateRequest)({
    params: common_schema_1.ParamsAddressIdSchema,
    body: user_schema_1.UpdateAddressSchema,
}), userController.updateAddressController);
userRouter.delete("/address/delete", (0, validate_request_middleware_1.validateRequest)({
    query: common_schema_1.QueryAddressIdSchema,
}), userController.deleteAddressController);
userRouter.get("/customers", (0, requireRole_middleware_1.requireRole)(user_types_1.UserRole.Admin, user_types_1.UserRole.Kitchen), userController.getAllCustomersController);
exports.default = userRouter;
