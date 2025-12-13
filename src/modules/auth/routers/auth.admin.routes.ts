import { Router } from "express";
import AdminAuthController from "../controllers/auth.admin.controllers";
import AuthService from "../services/auth.services";

const authAdminRouter = Router();

const authService = new AuthService();
const adminAuthController = new AdminAuthController(authService);

authAdminRouter.post("/signin", adminAuthController.adminSignInController);

export default authAdminRouter;
