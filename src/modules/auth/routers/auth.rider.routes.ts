import RiderAuthController from "@/modules/auth/controllers/auth.rider.controller";
import { Router } from "express";
import AuthService from "../services/auth.services";

const riderAdminRouter = Router();

const authService = new AuthService();
const riderAuthController = new RiderAuthController(authService);

riderAdminRouter.post("/signin", riderAuthController.riderSignInController);

export default riderAdminRouter;
