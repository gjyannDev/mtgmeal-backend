import { UserRole } from "../../user/types/user.types";
import AuthService from "../services/auth.services";
import { createSignInController } from "./signin.factory";

export default class KitchenAuthController {
  constructor(private readonly authService: AuthService) {}

  kitchenSignInController = createSignInController(
    this.authService,
    [UserRole.Kitchen],
    "minimal",
  );
}
