import { UserRole } from "../../user/types/user.types";
import AuthService from "../services/auth.services";
import { createSignInController } from "./signin.factory";

export default class AdminAuthController {
  constructor(private readonly authService: AuthService) {}

  adminSignInController = createSignInController(
    this.authService,
    [UserRole.Admin],
    "minimal"
  );
}
