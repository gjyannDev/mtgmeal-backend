import { UserRole } from "../../user/types/user.types";
import AuthService from "../services/auth.services";
import { createSignInController } from "./signin.factory";

export default class RiderAuthController {
  constructor(private readonly authService: AuthService) {}

  riderSignInController = createSignInController(
    this.authService,
    [UserRole.Rider],
    "full"
  );
}
