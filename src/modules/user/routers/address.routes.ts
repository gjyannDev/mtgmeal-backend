import { Router } from "express";
import {
  createAddressController,
  getAddressesController,
  getDefaultAddressByIdController,
  setDefaultAddressController,
} from "../controllers/address.controller";

const addressRouter = Router();

addressRouter.get("/user/get-all-address", getAddressesController);
addressRouter.get("/user/get-address", getDefaultAddressByIdController);
addressRouter.post("/user/post-address", createAddressController);
addressRouter.patch(
  "/user/set-default-address/:addressId",
  setDefaultAddressController
);

export default addressRouter;
