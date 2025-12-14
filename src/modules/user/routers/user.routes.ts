import { Router } from "express";
import UserController from "../controllers/user.controller";
import UserService from "../services/user.services";

const userRouter = Router();

const userService = new UserService();
const userController = new UserController(userService);

userRouter.get("/", userController.getUserController);

userRouter.get("/get-all-address", userController.getAddressesController);
userRouter.get(
  "/get-address",
  userController.getDefaultAddressByIdController
);
userRouter.post("/post-address", userController.createAddressController);
userRouter.patch(
  "/set-default-address/:addressId",
  userController.setDefaultAddressController
);
userRouter.get("/get-all-area", userController.getAllDeliveryAreaController);
userRouter.post("/post-area", userController.createDeliveryAreaController);

export default userRouter;
