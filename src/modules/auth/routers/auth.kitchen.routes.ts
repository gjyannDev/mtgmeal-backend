import { Router } from "express";
import KitchenAuthController from "../controllers/auth.kitchen.controllers";
import AuthService from "../services/auth.services";

const authKitchenRouter = Router();

const authService = new AuthService();
const kitchenAuthController = new KitchenAuthController(authService);

authKitchenRouter.post(
  "/signin",
  kitchenAuthController.kitchenSignInController,
);

export default authKitchenRouter;
