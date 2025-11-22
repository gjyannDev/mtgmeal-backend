import { Router } from "express";
import { adminSignInController } from "../controllers/auth.admin.controllers";

const authAdminRouter = Router();

authAdminRouter.post("/signin", adminSignInController);

export default authAdminRouter;
