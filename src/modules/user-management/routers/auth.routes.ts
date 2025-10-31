import { Router } from "express";
import { signUpHandler } from "../controllers/auth.controller";

const authRouter = Router();

authRouter.post("/signup", signUpHandler);

export default authRouter;
