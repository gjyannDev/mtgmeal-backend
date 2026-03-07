import { Router } from "express";
import UserController from "../controllers/user.controller";
import UserService from "../services/user.services";
import UserRepository from "@/modules/user/repository/user.repository";
import DeliveryAreaRepository from "@/modules/user/repository/delivery-area.repository";
import AddressRepository from "@/modules/user/repository/address.repository";
import { validateRequest } from "@/middleware/validate-request.middleware";
import { requireRole } from "@/middleware/requireRole.middleware";
import { UserRole } from "@/modules/user/types/user.types";
import {
  ParamsAddressIdSchema,
  QueryAddressIdSchema,
} from "@/shared/schema/common.schema";
import { UpdateAddressSchema } from "@/modules/user/user.schema";

const userRouter = Router();

const userRepository = new UserRepository();
const deliveryAreaRepository = new DeliveryAreaRepository();
const addressRepository = new AddressRepository();

const userService = new UserService(
  userRepository,
  addressRepository,
  deliveryAreaRepository,
);
const userController = new UserController(userService);

userRouter.get("/", userController.getUserController);

userRouter.get("/get-all-address", userController.getAddressesController);
userRouter.get("/get-address", userController.getDefaultAddressByIdController);
userRouter.post("/post-address", userController.createAddressController);
userRouter.patch(
  "/set-default-address/:addressId",
  userController.setDefaultAddressController,
);
userRouter.get("/get-all-area", userController.getAllDeliveryAreaController);
userRouter.post(
  "/post-area",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  userController.createDeliveryAreaController,
);
userRouter.patch(
  "/address/:addressId",
  validateRequest({
    params: ParamsAddressIdSchema,
    body: UpdateAddressSchema,
  }),
  userController.updateAddressController,
);
userRouter.delete(
  "/address/delete",
  validateRequest({
    query: QueryAddressIdSchema,
  }),
  userController.deleteAddressController,
);

userRouter.get(
  "/customers",
  requireRole(UserRole.Admin, UserRole.Kitchen),
  userController.getAllCustomersController,
);

export default userRouter;
